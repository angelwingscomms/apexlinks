//! Alerts while the app is closed. The site already sends standard web push, so the phone signs up
//! as if it were a browser (Push.java) and the words are unlocked here (RFC 8291).
use crate::app::{App, s};
use crate::{java, net, screens};
use p256::elliptic_curve::sec1::ToSec1Point;
use p256::{PublicKey, SecretKey};
use ring::{aead, hkdf, rand};
use ring::rand::SecureRandom;
use serde_json::{Value, json};

pub const OFF: u8 = 1;
pub const ON: u8 = 2;

type Then = Box<dyn FnOnce(&mut App, bool)>;
thread_local! {
    static THEN: std::cell::RefCell<Option<Then>> = Default::default();
}

fn kept() -> Value {
    std::fs::read(net::file("push")).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default()
}
/// what the phone allows right now: 1 off, 2 on, 3 blocked, 4 not possible here
pub fn look(a: &mut App) {
    let v = java::text_of("pushState", &[], &[]).parse().unwrap_or(4);
    a.push = if v == ON && s(&kept(), "endpoint").is_empty() { OFF } else { v };
}
pub fn enable(a: &mut App, then: impl FnOnce(&mut App, bool) + 'static) {
    THEN.with(|t| *t.borrow_mut() = Some(Box::new(then)));
    a.api_any("GET", "/api/push", Value::Null, |a, r| {
        let key = s(&r.json(), "key").to_string();
        if key.is_empty() { done(a, false) } else { java::up("pushOn", &[&key], &[]) }
    });
}
/// the phone's answer: an address to send to, or nothing
pub fn signed_up(a: &mut App, endpoint: &str) {
    if endpoint.is_empty() {
        look(a);
        return done(a, false);
    }
    let mut k = kept();
    if s(&k, "d").is_empty() {
        let (mut d, mut auth) = ([0u8; 32], [0u8; 16]);
        let key = loop {
            let _ = rand::SystemRandom::new().fill(&mut d);
            if let Ok(k) = SecretKey::from_slice(&d) {
                break k;
            }
        };
        let _ = rand::SystemRandom::new().fill(&mut auth);
        k = json!({ "d": net::b64(&d), "p256dh": net::b64(key.public_key().to_sec1_point(false).as_bytes()), "auth": net::b64(&auth) });
    }
    k["endpoint"] = endpoint.into();
    let _ = std::fs::write(net::file("push"), k.to_string());
    let b = json!({ "endpoint": endpoint, "keys": { "p256dh": k["p256dh"], "auth": k["auth"] } });
    a.api_any("POST", "/api/push/subscribe", b, |a, r| {
        look(a);
        done(a, r.ok());
    });
}
fn done(a: &mut App, ok: bool) {
    if let Some(f) = THEN.with(|t| t.borrow_mut().take()) {
        f(a, ok);
    }
}
pub fn disable(a: &mut App) {
    let k = kept();
    let _ = std::fs::remove_file(net::file("push"));
    java::up("pushOff", &[], &[]);
    a.push = OFF;
    if !s(&k, "endpoint").is_empty() {
        a.api_any("POST", "/api/push/unsubscribe", json!({ "endpoint": k["endpoint"] }), |_, _| {});
    }
}
/// once a day, tell the site this phone's address again, in case either side lost it
pub fn sync(a: &mut App) {
    look(a);
    let old = std::fs::metadata(net::file("push")).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|e| e.as_secs() > 86_400);
    if a.push == ON && old {
        enable(a, |_, _| {});
    }
}

struct Len(usize);
impl hkdf::KeyType for Len {
    fn len(&self) -> usize {
        self.0
    }
}
fn stretch(salt: &[u8], key: &[u8], info: &[&[u8]], n: usize) -> Option<Vec<u8>> {
    let mut o = vec![0; n];
    hkdf::Salt::new(hkdf::HKDF_SHA256, salt).extract(key).expand(info, Len(n)).ok()?.fill(&mut o).ok()?;
    Some(o)
}
/// salt 16, record size 4, key length 1, their key 65, then the locked words
fn unlock(k: &Value, b: &[u8]) -> Option<Vec<u8>> {
    let (salt, theirs) = (b.get(..16)?, b.get(21..21 + *b.get(20)? as usize)?);
    let mut body = b[21 + theirs.len()..].to_vec();
    let get = |x: &str| net::unb64(s(k, x));
    let mine = SecretKey::from_slice(&get("d")).ok()?;
    let shared = p256::ecdh::diffie_hellman(mine.to_nonzero_scalar(), PublicKey::from_sec1_bytes(theirs).ok()?.as_affine());
    let ikm = stretch(&get("auth"), shared.raw_secret_bytes(), &[b"WebPush: info\0", &get("p256dh"), theirs], 32)?;
    let key = stretch(salt, &ikm, &[b"Content-Encoding: aes128gcm\0"], 16)?;
    let nonce = stretch(salt, &ikm, &[b"Content-Encoding: nonce\0"], 12)?;
    let key = aead::LessSafeKey::new(aead::UnboundKey::new(&aead::AES_128_GCM, &key).ok()?);
    let n = key.open_in_place(aead::Nonce::try_assume_unique_for_key(&nonce).ok()?, aead::Aad::empty(), &mut body).ok()?.len();
    body.truncate(n);
    // a 2 and then zeros mark the end
    body.truncate(body.iter().rposition(|x| *x != 0)?);
    Some(body)
}

/// title, words, link, conversation, picture, who to answer, r or u, time, unread; nothing when it should stay quiet
pub fn arrived(a: Option<&mut App>, b: &[u8]) -> Option<Vec<String>> {
    let p: Value = serde_json::from_slice(&unlock(&kept(), b)?).ok()?;
    let conv = s(&p, "conv");
    if a.is_some_and(|a| a.shown && a.stack.last().and_then(|o| o.page.as_ref()).is_some_and(|q| !conv.is_empty() && q.conv() == conv)) {
        return None;
    }
    let or = |k: &str, d: &str| if s(&p, k).is_empty() { d.to_string() } else { s(&p, k).to_string() };
    let url = or("url", "/find");
    let url = url.strip_prefix(net::ORIGIN).unwrap_or(&url);
    let url = if url.starts_with('/') && !url.starts_with("//") { url.to_string() } else { "/find".into() };
    let n = |k: &str| p[k].as_i64().unwrap_or(0).to_string();
    // with a pin set it only says that something came, not who or what
    if net::file("pin").exists() {
        return Some(vec!["apexlinks".into(), "new message".into(), url, String::new(), String::new(), String::new(), String::new(), "0".into(), n("unread")]);
    }
    let body = or("body", if s(&p, "image").is_empty() { "new message" } else { "sent a photo" });
    Some(vec![or("title", "apexlinks"), body, url, conv.into(), or("image", ""), or("reply_to", ""), or("kind", "u"), n("ts"), n("unread")])
}
/// a button on the alert was pressed. Runs off the screen's thread
pub fn pressed(conv: &str, kind: &str, to: &str, text: &str) {
    let (url, b) = if text.is_empty() { ("/api/read", json!({ "conv": conv })) } else { ("/api/send", json!({ if kind == "r" { "group" } else { "to" }: to, "text": text })) };
    if !net::call("POST", url, net::Body::Json(b)).is_some_and(|r| r.ok()) && !text.is_empty() {
        java::toast("your reply was not sent.");
    }
}

// ---- src/lib/components/NotifyPrompt.svelte ----

/// after a first message has gone out is the sane moment to ask, never at a cold start
pub fn nag(a: &mut App) {
    let fresh = std::fs::metadata(net::file("later")).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|e| e.as_secs() < 14 * 86_400);
    if a.push == 0 {
        look(a);
    }
    a.nag = (net::file("sent").exists() && !fresh && a.push == OFF && a.signed_in()) as u8;
}
pub fn prompt(a: &App) -> Vec<crate::ui::Node> {
    use crate::ui::*;
    if a.nag == 0 || a.call.is_some() {
        return vec![];
    }
    let low = if screens::is_fit(a.here()) { "bottom-[calc(140px+env(safe-area-inset-bottom))]" } else { "bottom-[calc(84px+env(safe-area-inset-bottom))]" };
    vec![div(format!("layer anim-up absolute inset-x-4 {low} sm:bottom-6 sm:left-auto sm:w-96"), [
        div("flex items-center justify-between gap-4 rounded-lg border border-line bg-ground px-4 py-3 text-[13px]", [
            if a.nag == 2 {
                t("text-ink-soft", "Notifications are on. Some phones aggressively limit background apps to save battery — if messages stop arriving, check your phone's battery settings and allow apexlinks to run in the background.")
            } else {
                t("text-ink-soft", "Turn on notifications so you never miss a message.")
            },
            if a.nag == 2 { none() } else {
                div("-my-3 min-h-11 shrink-0 px-2 text-[13px] text-accent flex items-center", [t("", "enable")]).tap(|a| enable(a, |a, ok| {
                    a.nag = if ok { 2 } else { 0 };
                    a.dirty = true;
                }))
            },
            div("-my-3 -mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-mute", [icon("x", 16.0, "")]).label("dismiss").tap(|a| {
                let _ = std::fs::write(net::file("later"), "");
                a.nag = 0;
            }),
        ]),
    ]).key("nag")]
}

#[cfg(test)]
mod test {
    use super::*;
    /// the worked example at the end of RFC 8291
    #[test]
    fn rfc_8291() {
        let k = json!({
            "d": "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94",
            "p256dh": "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
            "auth": "BTBZMqHH6r4Tts7J_aSIgg",
        });
        let b = net::unb64("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
        assert_eq!(unlock(&k, &b).unwrap(), b"When I grow up, I want to be a watermelon");
    }
}

//! Your own profile and settings: src/routes/me, with PhoneInput, Tags and PinSettings.
use super::parts::*;
use super::*;
use crate::alerts;
use crate::app::on;

#[derive(Default)]
pub struct Me {
    d: Value,
    ready: bool,
    name: String,
    age: String,
    sex: String,
    p: Place,
    phone: Phone,
    phone_err: &'static str,
    tags: Vec<String>,
    tag: String,
    told: &'static str, // what became of the last tag
    save: &'static str, // "", pending, saving, saved, error
    timer: u32,
    locating: bool,
    used: bool, // the "use my location" button already answered the guess
    pin: Pin,
    link: Link,
}
#[derive(Default)]
struct Pin {
    open: bool,
    now: String,
    next: String,
    again: String,
    busy: bool,
    msg: &'static str,
}
#[derive(Default)]
struct Link {
    email: String,
    pw: String,
    busy: bool,
    ok: bool,
    err: &'static str,
}

// ---- src/lib/PhoneInput.svelte ----

#[derive(Default)]
struct Phone {
    full: String,
    num: String,
    land: Option<usize>, // a row of the dial codes
    q: String,
}
impl Phone {
    fn set(&mut self, full: String) {
        self.full = full;
        if !self.full.is_empty() {
            let hit = rows(2).iter().position(|r| self.full.starts_with(r[2]));
            self.num = hit.map_or(self.full.clone(), |i| self.full[rows(2)[i][2].len()..].into());
            self.land = hit.or(self.land);
        }
    }
    fn join(&mut self) {
        let full = self.land.map_or(self.num.clone(), |i| format!("{}{}", rows(2)[i][2], self.num.trim_start_matches('0')));
        self.set(full);
    }
    /// src/lib/phone.ts: is this a length numbers there can have?
    fn wrong(&self, country: &str) -> &'static str {
        const SHORT: &str = "Number is too short for this country";
        if self.full.is_empty() || country.is_empty() {
            return "";
        }
        let digits: String = self.full.chars().filter(char::is_ascii_digit).collect();
        if digits.is_empty() {
            return "Not a valid phone number";
        }
        let (land, n) = match rows(2).iter().find(|r| self.full.starts_with(r[2])) {
            Some(r) => (r[0], digits.len() - (r[2].len() - 1)),
            None => (country, digits.trim_start_matches('0').len()),
        };
        let ok: Vec<usize> = rows(0).iter().find(|r| r[0] == land).map(|r| r[3].split(' ').filter_map(|x| x.parse().ok()).collect()).unwrap_or_default();
        match (ok.first(), ok.last()) {
            _ if n < 2 => SHORT,
            (Some(a), _) if n < *a => SHORT,
            (_, Some(b)) if n > *b => "Number is too long for this country",
            _ => "",
        }
    }
    fn view(&self, a: &App) -> Node {
        let open = a.drop == "dial";
        let mut out = vec![div("flex items-center rounded-[12px] border border-line bg-panel-solid focus-within:border-accent", [
            div("flex shrink-0 items-center gap-[5px] h-[48px] pl-[14px] pr-[10px] whitespace-nowrap", [
                match self.land {
                    Some(i) => div("flex items-center gap-[5px]", [t("text-[18px] leading-[1]", rows(2)[i][3]), t("text-[13px] font-medium", rows(2)[i][2])]),
                    None => t("text-[13px] text-mute", "+000"),
                },
                icon("chevron-down", 12.0, if open { "text-mute stroke-[3] rotate-180" } else { "text-mute stroke-[3]" }),
            ]).label("select country code").tap(|a| {
                if a.was != "dial" {
                    a.drop = "dial".into();
                    a.with::<Me>(None, |p, _| p.phone.q.clear());
                    java::focus("dial", -1);
                }
            }),
            field("h-[48px] min-w-0 flex-1 pl-2 pr-[14px]", Field { key: "phone".into(), value: self.num.clone(), hint: "phone number".into(), kind: 5, ..Default::default() }).label("phone number"),
        ])];
        if open {
            let q = self.q.to_lowercase();
            let list: Vec<Node> = rows(2).iter().enumerate().filter(|(_, r)| r[1].to_lowercase().contains(&q) || r[2].contains(&*q) || r[0].to_lowercase().contains(&q)).map(|(i, r)| {
                div(if self.land == Some(i) { "flex w-full items-center gap-2 rounded-[6px] px-[10px] py-2 text-[13px] font-medium text-ink bg-ink/6" } else { "flex w-full items-center gap-2 rounded-[6px] px-[10px] py-2 text-[13px] text-ink-soft" }, [
                    t("text-[18px] leading-[1]", r[3]),
                    t("min-w-0 flex-1 truncate", r[1]),
                    t("shrink-0 text-[12px] font-medium text-mute", r[2]),
                ]).tap(on(move |p: &mut Me, a| {
                    p.phone.land = Some(i);
                    p.phone.join();
                    p.touch(a);
                }))
            }).collect();
            let list = if list.is_empty() { vec![t("px-3 py-5 text-center text-[13px] text-mute", "No countries found")] } else { list };
            out.push(div("layer absolute top-full mt-1 left-0 w-[320px] max-h-[320px] overflow-hidden rounded-[10px] border border-line-2 bg-panel-solid flex flex-col", [
                div("shrink-0 border-b border-line p-2", [field("w-full min-h-[36px] rounded-[6px] border border-line bg-ground px-3 py-2 focus:border-accent", Field { key: "dial".into(), value: self.q.clone(), hint: "Search country...".into(), ..Default::default() })]),
                div("min-h-0 flex-1 overflow-y-auto p-1", list).key(("dial", q.len())),
            ]).key("dial").tap(|a| a.drop = a.was.clone()).keep());
        }
        div("relative w-full", out)
    }
}

impl HasPlace for Me {
    fn place(&mut self) -> &mut Place {
        &mut self.p
    }
    fn moved(&mut self, a: &mut App) {
        self.touch(a);
    }
}

impl Me {
    fn body(&self) -> Value {
        let mut b = json!({ "username": self.name, "gender": self.sex, "country": self.p.country, "state": self.p.region, "city": self.p.city, "whatsapp": self.phone.full });
        if let Ok(n) = self.age.parse::<i64>() {
            b["age"] = n.into();
        }
        b
    }
    /// typing saves itself, but only once the typing stops
    fn touch(&mut self, a: &mut App) {
        if self.phone.land.is_none() && self.phone.full.is_empty() {
            self.phone.land = rows(2).iter().position(|r| r[0] == self.p.country);
        }
        a.cancel(self.timer);
        self.save = "pending";
        self.timer = a.after_page::<Me>(2160, |p, a| {
            p.phone_err = p.phone.wrong(&p.p.country);
            if !p.phone_err.is_empty() {
                p.save = "error";
                return;
            }
            p.save = "saving";
            a.api::<Me>("POST", "/api/profile", p.body(), |p, _, r| {
                if p.save == "saving" {
                    p.save = if r.ok() { "saved" } else { "error" };
                }
            });
        });
    }
    /// a tag is one deliberate act, so it saves at once
    fn save_tags(&mut self, a: &mut App) {
        self.told = "saving…";
        a.api::<Me>("POST", "/api/profile", json!({ "interests": self.tags }), |p, _, r| p.told = if r.ok() { "saved" } else { "not saved — try again" });
    }
    fn detect(&mut self, a: &mut App) {
        self.locating = true;
        let uid = a.uid();
        locate(move |a, at| {
            let Some(at) = at else { return a.with::<Me>(Some(uid), |p, _| p.locating = false) };
            name_place(at, move |a, v| a.with::<Me>(Some(uid), |p, a| {
                p.locating = false;
                if s(&v, "countryCode").is_empty() {
                    return;
                }
                p.p.country = s(&v, "countryCode").into();
                let region = s(&v, "principalSubdivisionCode").split('-').nth(1).unwrap_or("");
                if !region.is_empty() {
                    p.p.region = region.into();
                }
                if !s(&v, "city").is_empty() {
                    p.p.city = s(&v, "city").into();
                }
                p.used = true;
                p.touch(a);
            }));
        });
    }
    /// "IP shows lagos, NG — use it?"
    fn guess(&self) -> Option<String> {
        let g = Place::of(&self.d["geo"], "country", "region", "city");
        let off = |a: &str, b: &str| !a.is_empty() && !b.is_empty() && a != b;
        (!self.used && !g.country.is_empty() && (off(&self.p.country, &g.country) || off(&self.p.region, &g.region) || off(&self.p.city, &g.city)))
            .then(|| format!("IP shows {} — use it?", [&*g.city, &*g.region, &*g.country].into_iter().filter(|x| !x.is_empty()).collect::<Vec<_>>().join(", ")))
    }
    fn set_pin(&mut self, a: &mut App, off: bool) {
        let k = &mut self.pin;
        k.msg = "";
        if !off {
            if k.next.len() < 4 {
                k.msg = "at least 4 digits";
            } else if k.next != k.again {
                k.msg = "the two pins don't match";
            }
            if !k.msg.is_empty() {
                return;
            }
        }
        k.busy = true;
        let b = if off { json!({ "current": k.now }) } else { json!({ "pin": k.next, "current": k.now }) };
        a.api::<Me>(if off { "DELETE" } else { "POST" }, "/api/pin", b, move |p, a, r| {
            p.pin.busy = false;
            if r.ok() {
                p.pin = Pin::default();
                a.after(0, |a| a.reload());
                return;
            }
            p.pin.msg = match r.code {
                403 => "that is not your current pin",
                409 if !off => "connect google or set a password first",
                _ if off => "could not remove",
                _ => "could not save",
            };
        });
    }
    fn set_password(&mut self, a: &mut App) {
        let k = &mut self.link;
        if k.busy || !k.email.contains('@') || k.pw.chars().count() < 6 {
            k.err = "could not link — check your email and try again.";
            return;
        }
        (k.busy, k.ok, k.err) = (true, false, "");
        a.api::<Me>("POST", "/api/auth/set-password", json!({ "email": k.email, "password": k.pw }), |p, a, r| {
            let k = &mut p.link;
            k.busy = false;
            match r.code {
                200..=299 => {
                    k.ok = true;
                    k.pw.clear();
                    a.after(0, |a| a.reload());
                }
                409 => k.err = "that email is already in use — try logging in instead.",
                _ => k.err = "could not link — check your email and try again.",
            }
        });
    }
}

impl Page for Me {
    fn data(&mut self, a: &mut App, d: Value) {
        let p = &d["p"];
        // what is being typed wins over what the server still has
        if !self.ready || self.save.is_empty() {
            self.ready = true;
            (self.name, self.sex) = (s(p, "u").into(), s(p, "r").into());
            self.age = p["ag"].as_i64().map_or(String::new(), |n| n.to_string());
            self.p = Place::of(p, "co", "st", "ci");
            // a missing key was never set, an empty one was cleared on purpose: only the first gets a guess
            let g = Place::of(&d["geo"], "country", "region", "city");
            for (k, mine, guess) in [("co", &mut self.p.country, g.country), ("st", &mut self.p.region, g.region), ("ci", &mut self.p.city, g.city)] {
                if p[k].is_null() {
                    *mine = guess;
                }
            }
            self.phone.set(s(p, "w").into());
            if self.phone.land.is_none() {
                self.phone.land = rows(2).iter().position(|r| r[0] == self.p.country);
            }
            self.tags = p["i"].as_array().into_iter().flatten().filter_map(|x| Some(x.as_str()?.to_string())).collect();
        }
        self.d = d;
        alerts::look(a);
    }
    fn shown(&mut self, a: &mut App) {
        alerts::look(a);
    }
    fn leave(&mut self, a: &mut App) {
        // the last words typed are not lost by closing the page
        if self.save == "pending" && self.phone.wrong(&self.p.country).is_empty() {
            a.cancel(self.timer);
            net::send("POST", "/api/profile".into(), net::Body::Json(self.body()), |_, _| {});
        }
    }
    fn typed(&mut self, a: &mut App, k: &str, v: &str) {
        let digits = || v.chars().filter(char::is_ascii_digit).take(12).collect::<String>();
        match k {
            "name" => self.name = v.into(),
            "age" => self.age = v.into(),
            "city" => self.p.city = v.into(),
            "phone" => {
                self.phone.num = v.into();
                self.phone.join();
            }
            "dial" => return self.phone.q = v.into(),
            "tag" => return self.tag = v.into(),
            "pin-now" => return self.pin.now = digits(),
            "pin-next" => return self.pin.next = digits(),
            "pin-again" => return self.pin.again = digits(),
            "email" => return self.link.email = v.into(),
            _ => return self.link.pw = v.into(),
        }
        self.touch(a);
    }
    fn enter(&mut self, a: &mut App, k: &str) {
        match k {
            "tag" => {
                let x = self.tag.trim().to_string();
                if !x.is_empty() && !self.tags.iter().any(|y| y.to_lowercase() == x.to_lowercase()) {
                    self.tags.push(x);
                    self.tag.clear();
                    self.save_tags(a);
                }
            }
            "email" => java::focus("pw", -1),
            "pw" => self.set_password(a),
            "pin-now" | "pin-next" | "pin-again" => self.set_pin(a, false),
            _ => {}
        }
    }

    fn view(&self, a: &App) -> Node {
        let d = &self.d;
        let title = if self.name.is_empty() { s(&d["p"], "m").split('@').next().unwrap_or("") } else { &self.name };
        let name = |x: &'static str| t("eyebrow mt-4", x);
        let over = |x: &'static str| t("eyebrow leading-[1.6875]", x);
        let mut form = vec![
            name("username"),
            field("field", Field { key: "name".into(), value: self.name.clone(), hint: "display handle".into(), max: 54, kind: 9, ..Default::default() }),
            name("tags"),
            tag_box(&self.tags, "tag", &self.tag, true, |a, i| a.with::<Me>(None, |p, a| {
                p.tags.remove(i);
                p.save_tags(a);
            })),
            t("min-h-4 text-[12px] text-ink-soft", self.told),
            div("mt-4 flex gap-3", [
                div("min-w-0 flex-1", [over("age"), field("field", Field { key: "age".into(), value: self.age.clone(), hint: "—".into(), kind: 3, max: 3, ..Default::default() })]),
                div("min-w-0 flex-1", [over("gender"), select(a, "gender", &self.sex, vec![("m".into(), "male".into()), ("f".into(), "female".into()), ("o".into(), "other".into())], "not set", |a, v| {
                    let v = v.to_string();
                    a.with::<Me>(None, |p, a| {
                        p.sex = v;
                        p.touch(a);
                    });
                })]),
            ]),
            name("location"),
            places::<Me>(a, &self.p, "no country"),
            div("mt-2 flex items-center gap-3", [
                t("btn text-[12px] disabled:opacity-50", if self.locating { "detecting…" } else { "use my location" }).tap(on(|p: &mut Me, a| p.detect(a))).off(self.locating),
                self.guess().map_or(none(), |g| t("text-[12px] text-accent underline", g).tap(on(|p: &mut Me, a| p.detect(a)))),
            ]),
            name("whatsapp number (optional)"),
            self.phone.view(a),
        ];
        if !self.phone_err.is_empty() {
            form.push(t("mt-1 text-xs text-danger", self.phone_err));
        }
        form.push(match self.save {
            "" => none(),
            "saved" => t("mt-5 text-[13px] tracking-[0.04em] text-accent", "saved"),
            "error" => t("mt-5 text-[13px] tracking-[0.04em] text-danger", "could not save changes"),
            _ => t("mt-5 text-[13px] tracking-[0.04em] text-mute", "saving…"),
        });

        let mutes = d["mutes"].as_array().map(Vec::as_slice).unwrap_or_default();
        let muted = if mutes.is_empty() {
            t("text-[13px] text-mute", "nothing muted.")
        } else {
            div("", [
                t("text-[13px] text-mute mb-2 mt-3", "muted"),
                div("flex flex-col gap-2", mutes.iter().map(|m| {
                    let id = s(m, "target").to_string();
                    div("flex items-center justify-between gap-2 rounded-[10px] border border-line bg-panel-solid px-3 py-2", [
                        t("text-[13px] text-ink", s(m, "name").to_string()),
                        div("flex items-center gap-3", [
                            m["until"].as_f64().filter(|u| *u > 0.0).map_or(none(), |u| t("text-[11px] text-mute", format!("until {}", date(u)))),
                            t("btn text-[12px]", "unmute").label(format!("unmute {}", s(m, "name"))).tap(on(move |_: &mut Me, a| {
                                let gone = id.clone();
                                a.api::<Me>("DELETE", format!("/api/mute?target={}", net::enc(&id)), Value::Null, move |p, _, r| if r.ok() {
                                    if let Some(v) = p.d["mutes"].as_array_mut() {
                                        v.retain(|m| m["target"] != gone);
                                    }
                                });
                            })),
                        ]),
                    ])
                }).collect::<Vec<_>>()),
            ])
        };
        let alert = match a.push {
            0 => none(),
            1 => t("btn", "enable").tap(|a| alerts::enable(a, |_, _| {})),
            2 => t("btn", "disable").tap(alerts::disable),
            3 => t("text-[11px] text-mute", "notifications are blocked in your phone’s settings"),
            _ => t("text-[11px] text-mute", "notifications are not supported on this phone"),
        };
        let mut out = vec![
            t("eyebrow", "your card"),
            t("display mt-3 mb-6 text-[clamp(24px,4vw,34px)]", if title.is_empty() { "profile".to_string() } else { title.into() }),
            t("text-[13px] -mt-6 mb-3 flex min-h-11 w-fit items-center text-accent underline underline-offset-[4px] decoration-accent/40", "view profile").go(profile_url(&self.name, s(d, "id"))),
            div("flex flex-col gap-2", form),
            div("card mt-4", [
                t("eyebrow mb-3", "notifications"),
                muted,
                div("mt-4 flex items-center justify-between", [t("text-[13px] text-ink", "push notifications"), alert]),
            ]),
            self.pin_card(),
        ];
        let code = s(d, "partner_code");
        if !code.is_empty() {
            let url = format!("{}/i/{code}", net::ORIGIN);
            let u = url.clone();
            out.push(div("card mt-4", [
                t("eyebrow mb-3", "invite link"),
                t("text-[13.5px] leading-[1.55] text-ink-soft", "share this — when someone signs up and buys credits, you get 54% back as credits."),
                t("mt-3 font-mono text-[13px] text-ink", url).hold(move |_| {
                    java::up("copy", &[&u], &[]);
                    java::toast("copied");
                }),
                t("mt-2 text-[12px] text-mute", format!("code · {code}")),
            ]));
        }
        if a.user["is_device"] == true {
            let k = &self.link;
            out.push(div("mt-4 border-t border-line pt-8", [
                t("eyebrow", "link your account"),
                t("mt-2 text-[13.5px] text-ink-soft", "you're on a temporary account tied to this device. link google or set a password so you can log in from anywhere and never lose your rooms."),
                t("btn btn-amber mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-[13px]", "continue with google").go("/google"),
                div("mt-4 flex max-w-[360px] flex-col gap-2", [
                    field("field", Field { key: "email".into(), value: k.email.clone(), hint: "email".into(), kind: 1, ..Default::default() }),
                    field("field", Field { key: "pw".into(), value: k.pw.clone(), hint: "password (min 6 characters)".into(), kind: 2, ..Default::default() }),
                    t("btn px-4 py-2 text-[13px] disabled:opacity-50", if k.busy { "saving…" } else { "set password" }).tap(on(|p: &mut Me, a| p.set_password(a))).off(k.busy),
                    if k.err.is_empty() { none() } else { t("text-[13px] text-red-400", k.err) },
                    if k.ok { t("text-[13px] text-accent", "linked — you can now log in from any device.") } else { none() },
                ]),
            ]));
        }
        div("mx-auto max-w-[560px]", out)
    }
}

impl Me {
    /// src/lib/components/PinSettings.svelte
    fn pin_card(&self) -> Node {
        let (d, k) = (&self.d["pin"], &self.pin);
        let is = d["on"] == true;
        const SAY: &str = "text-[13.5px] leading-[1.55] text-ink-soft";
        let mut out = vec![div("eyebrow mb-3 flex items-center gap-1.5", [icon("lock-keyhole", 11.0, ""), t("", "app lock")])];
        if d["allowed"] != true {
            out.push(t(SAY, "a pin needs an account you can sign back into, because signing in again is the only way past a pin you forget. connect google or set a password first."));
            out.push(t("btn mt-3", "link an account").go("/me#link-account"));
            return div("card mt-4", out);
        }
        out.push(t(SAY, if is { "this account asks for a pin every time it opens." } else { "ask for a 4-12 digit pin every time this account opens, on every device." }));
        let show = || on(|p: &mut Me, _| p.pin.open = true);
        if !k.open {
            out.push(if is { div("mt-3 flex gap-2", [t("btn", "change pin").tap(show()), t("btn", "turn off").tap(show())]) } else { t("btn btn-amber mt-3", "set a pin").tap(show()) });
        } else {
            let one = |key: &'static str, v: &str, hint: &'static str| field("field", Field { key: key.into(), value: v.into(), hint: hint.into(), kind: 3, max: 12, ..Default::default() });
            out.push(div("mt-3 flex max-w-[300px] flex-col gap-2", [
                if is { one("pin-now", &k.now, "current pin") } else { none() },
                one("pin-next", &k.next, if is { "new pin" } else { "pin · 4-12 digits" }),
                one("pin-again", &k.again, "repeat it"),
                div("flex gap-2", [
                    t("btn btn-amber disabled:opacity-50", if k.busy { "saving…" } else if is { "change pin" } else { "turn on" }).tap(on(|p: &mut Me, a| p.set_pin(a, false))).off(k.busy),
                    t("btn", "cancel").tap(on(|p: &mut Me, _| p.pin = Pin::default())),
                    if is { t("btn ml-auto disabled:opacity-50", "turn off").tap(on(|p: &mut Me, a| p.set_pin(a, true))).off(k.busy) } else { none() },
                ]),
            ]));
            out.push(t("mt-3 text-[12px] leading-[1.55] text-mute", "setting or changing the pin signs out every other device."));
        }
        if !k.msg.is_empty() {
            out.push(t("mt-2 text-[13px] text-danger", k.msg));
        }
        div("card mt-4", out)
    }
}

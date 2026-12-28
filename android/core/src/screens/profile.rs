//! Someone's profile: src/routes/@[username]/+page.svelte, and the mute button
use super::*;
use crate::app::on;

#[derive(Default)]
pub struct Profile {
    d: Value,
    mute: Mute,
    all: bool,
    common: String,
    why: String,
    busy: bool,
}
impl HasMute for Profile {
    fn mute(&mut self) -> &mut Mute {
        &mut self.mute
    }
}
impl Page for Profile {
    fn data(&mut self, _: &mut App, d: Value) {
        self.mute = Mute { on: d["muted"] == true, target: s(&d, "id").into(), kind: "u", ..Default::default() };
        self.d = d;
    }
    fn back(&mut self, _: &mut App) -> bool {
        std::mem::take(&mut self.mute.open)
    }
    fn over(&self, _: &App) -> Vec<Node> {
        mute_box::<Profile>(&self.mute, "notifications from this person")
    }
    fn view(&self, a: &App) -> Node {
        let (d, u) = (&self.d, &self.d["u"]);
        let mine = a.signed_in() && a.me() == s(d, "id");
        let name = if s(u, "u").is_empty() { "user" } else { s(u, "u") };
        let mut facts = vec![];
        let mut fact = |k: &'static str, v: String| {
            if !v.is_empty() {
                facts.push(div("flex items-baseline gap-3", [t("eyebrow w-[100px] shrink-0", k), t("text-[13px] text-ink", v)]));
            }
        };
        for (k, f) in [("country", "co"), ("state", "st"), ("city", "ci")] {
            fact(k, s(u, f).into());
        }
        fact("age", u["ag"].as_i64().map_or(String::new(), |v| v.to_string()));
        fact("gender", s(u, "r").into());
        fact("phone", s(u, "w").into());
        if !s(d, "tz").is_empty() {
            fact("local time", java::text_of("zone", &[s(d, "tz")], &[]));
        }
        let mut out = vec![t("display mb-6 text-[clamp(24px,4vw,34px)]", name.to_string())];
        if !facts.is_empty() {
            out.push(div("card mb-6 flex flex-col gap-3", facts));
        }
        if let Some(n) = d["alike"].as_f64() {
            out.push(t("mb-3 text-[15px] text-accent", format!("you're {n}% alike")));
        }
        if !s(u, "a").is_empty() {
            out.push(div("card mb-6", [t("text-[13px] leading-[1.6] text-ink-soft", s(u, "a").to_string())]));
        }
        if let Some(l) = d["listings"].as_array().filter(|l| !l.is_empty()) {
            out.push(div("mb-6", [
                t("eyebrow mb-2", if mine { "your listings" } else { "listings" }),
                div("grid grid-cols-1 gap-2.5", l.iter().map(|l| listing_card(l, None, false)).collect::<Vec<_>>()),
            ]));
        }
        if let Some(g) = d["shared"].as_array().filter(|g| !g.is_empty()) {
            out.push(div("card mb-6", [
                div("flex w-full items-center justify-between", [
                    t("text-[13px] text-ink-soft", format!("{} group{} in common", g.len(), if g.len() == 1 { "" } else { "s" })),
                    t(if self.all { "text-[10px] text-faint rotate-180" } else { "text-[10px] text-faint" }, "▾"),
                ]).tap(on(|p: &mut Profile, _| p.all = !p.all)),
                if self.all { div("mt-3 flex flex-col gap-2", g.iter().map(|g| t("text-[13px] text-ink", s(g, "name").to_string()).go(format!("/~{}", s(g, "id")))).collect::<Vec<_>>()) } else { none() },
            ]));
        }
        if a.signed_in() && !mine {
            out.push(div("mb-6", if !self.common.is_empty() {
                vec![t("card text-[13px] text-ink", self.common.clone())]
            } else {
                vec![
                    t("btn text-[13px] disabled:opacity-50", if self.busy { "looking…" } else { "find our common ground" }).tap(on(|p: &mut Profile, a| {
                        (p.busy, p.why) = (true, String::new());
                        a.api::<Profile>("GET", format!("/api/user/{}/common", s(&p.d, "id")), Value::Null, |p, _, r| {
                            let v = r.json();
                            p.busy = false;
                            if v["ok"] == true { p.common = s(&v, "text").into() } else { p.why = if s(&v, "reason").is_empty() { "busy".into() } else { s(&v, "reason").into() } }
                        });
                    })).off(self.busy),
                    match self.why.as_str() {
                        "blank_profiles" => rich("mt-2 text-[12px] text-mute", [run("", "one of you has an empty profile. "), run("text-accent", "write yours").go("/me"), run("", ".")]),
                        "busy" => t("mt-2 text-[12px] text-mute", "try again in a minute."),
                        _ => none(),
                    },
                ]
            }));
        }
        out.push(div("flex flex-wrap gap-3", if mine {
            vec![t("btn", "edit profile").go("/me")]
        } else {
            vec![
                t("btn btn-amber", "message").go(format!("/chat/{}", s(d, "id"))),
                if a.signed_in() { mute_button::<Profile>(&self.mute, "notifications from this person") } else { none() },
                if s(d, "wu").is_empty() { none() } else { t("btn text-[13px]", "whatsapp").go(s(d, "wu")) },
            ]
        }));
        div("mx-auto max-w-[560px]", out)
    }
}

// ---- src/lib/components/MuteButton.svelte ----

#[derive(Default)]
pub struct Mute {
    pub on: bool,
    pub open: bool,
    pub target: String,
    pub kind: &'static str,
    busy: bool,
}
pub trait HasMute: Page {
    fn mute(&mut self) -> &mut Mute;
}
pub fn mute_button<P: HasMute>(m: &Mute, label: &str) -> Node {
    div("btn px-3 py-2 text-[12px] max-sm:w-11 max-sm:px-0 disabled:opacity-50", [icon(if m.on { "bell-off" } else { "bell" }, 14.0, "")]).tap(on(|p: &mut P, a| {
        let m = p.mute();
        if !m.on {
            m.open = true;
            return;
        }
        m.busy = true;
        let u = format!("/api/mute?target={}", net::enc(&m.target));
        a.api::<P>("DELETE", u, Value::Null, |p, _, r| {
            let m = p.mute();
            m.busy = false;
            m.on &= !r.ok();
        });
    })).off(m.busy).label(format!("{} {label}", if m.on { "unmute" } else { "mute" }))
}
pub fn mute_box<P: HasMute>(m: &Mute, label: &str) -> Vec<Node> {
    if !m.open {
        return vec![];
    }
    let pick = |name: &'static str, ms: f64| t("btn !justify-start text-[13px]", name).tap(on(move |p: &mut P, a| {
        let m = p.mute();
        m.busy = true;
        let body = json!({ "target": m.target, "kind": m.kind, "until": if ms > 0.0 { (now() + ms) as i64 } else { 0 } });
        a.api::<P>("POST", "/api/mute", body, |p, _, r| {
            let m = p.mute();
            m.busy = false;
            if r.ok() {
                (m.on, m.open) = (true, false);
            }
        });
    }));
    const HOUR: f64 = 3_600_000.0;
    crate::app::modal(format!("mute {label}"), false, on(|p: &mut P, _| p.mute().open = false), vec![div("flex flex-col gap-2", [pick("8 hours", 8.0 * HOUR), pick("1 week", 168.0 * HOUR), pick("until i turn it back on", 0.0)])])
}

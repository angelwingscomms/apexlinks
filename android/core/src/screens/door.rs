//! Signing in (src/routes/login) and the app lock (src/routes/lock)
use super::*;
use crate::app::on;

pub struct Login {
    next: String,
    join: bool,
    email: String,
    pw: String,
    msg: String,
    code: String,
    busy: bool,
}
impl Login {
    pub fn new(path: &str) -> Login {
        let c = net::param(path, "c").trim().to_lowercase();
        if !c.is_empty() {
            net::set_cookie("ref_code", Some(net::enc(&c)));
        }
        let next = net::param(path, "next");
        let next = if next.starts_with('/') && !next.starts_with("//") && !next.contains('\\') { next } else { String::new() };
        Login { next, join: false, email: String::new(), pw: String::new(), msg: String::new(), code: net::cookie("ref_code").map_or(c, |v| net::dec(&v)), busy: false }
    }
    fn send(&mut self, a: &mut App) {
        if self.busy {
            return;
        }
        self.msg = if !self.email.contains('@') { "type your email.".into() } else if self.pw.chars().count() < 6 { "the password needs 6 or more characters.".into() } else { String::new() };
        if !self.msg.is_empty() {
            return;
        }
        self.busy = true;
        let mut b = json!({ "e": self.email.trim(), "p": self.pw });
        if self.join {
            b["c"] = self.code.clone().into();
        }
        a.api::<Login>("POST", if self.join { "/api/auth/register" } else { "/api/auth/login" }, b, |p, a, r| {
            p.busy = false;
            if r.ok() {
                if p.join {
                    net::set_cookie("ref_code", None);
                }
                let to = if p.next.is_empty() { "/".to_string() } else { p.next.clone() };
                a.after(0, move |a| a.fresh(&to));
            } else {
                p.msg = if r.code == 0 { "no connection. try again.".into() } else { r.why(if p.join { "failed" } else { "bad credentials" }) };
            }
        });
    }
}
impl Page for Login {
    fn typed(&mut self, _: &mut App, k: &str, v: &str) {
        if k == "email" { self.email = v.into() } else { self.pw = v.into() }
    }
    fn enter(&mut self, a: &mut App, k: &str) {
        if k == "email" { java::focus("pw", -1) } else { self.send(a) }
    }
    fn view(&self, a: &App) -> Node {
        let n = &self.next;
        let (head, sub) = if n.starts_with("/new") {
            ("post your\nlisting", "sign in or create an account to post your listing.")
        } else if ["/services", "/products", "/chat", "/@"].iter().any(|p| n.starts_with(p)) {
            ("sign in to\nmessage", "sign in or create an account so you can send messages.")
        } else {
            ("sign\nin", "sign in to post listings and message people.")
        };
        let q: Vec<String> = [("c", &self.code), ("next", n)].iter().filter(|x| !x.1.is_empty()).map(|(k, v)| format!("{k}={}", net::enc(v))).collect();
        let google = if q.is_empty() { "/google".into() } else { format!("/google?{}", q.join("&")) };
        div("mx-auto mt-[3vh] max-w-[380px]", [
            t("eyebrow", "apexlinks"),
            t("display mt-4 whitespace-pre-line text-[clamp(26px,5vw,38px)] leading-[0.96]", if self.join { "create\naccount" } else { head }),
            t("mt-5 text-[13px] leading-[1.6] text-ink-soft", sub),
            t("btn btn-amber mt-5 w-full", "continue with google").go(google),
            div("my-4 flex items-center gap-2.5 text-[12px] text-faint", [div("h-px flex-1 bg-line", []), t("", "or"), div("h-px flex-1 bg-line", [])]),
            div("flex flex-col gap-2.5", [
                field("field", Field { key: "email".into(), value: self.email.clone(), hint: "email".into(), kind: 1, ..Default::default() }),
                field("field", Field { key: "pw".into(), value: self.pw.clone(), hint: "password (6+ characters)".into(), kind: 2, ..Default::default() }),
                div("btn btn-amber mt-1.5 flex w-full items-center justify-center gap-2 disabled:opacity-50", [icon(if self.join { "user-plus" } else { "log-in" }, 16.0, ""), t("", if self.join { "create account" } else { "log in" })])
                    .tap(on(|p: &mut Login, a| p.send(a))).off(self.busy),
            ]),
            if self.msg.is_empty() { none() } else { t("mt-2 text-[13px] text-[#e2674c]", self.msg.clone()) },
            div("mt-4 flex flex-wrap items-center text-[13.5px] text-mute", [
                t("", if self.join { "already a member?" } else { "new to apexlinks?" }),
                div("ml-[3.33px] flex min-h-11 items-center px-1 text-accent", [t("", if self.join { "log in" } else { "create an account" })]).tap(on(|p: &mut Login, _| p.join = !p.join)),
            ]),
            rich("mt-4 text-[12px] text-mute", [
                run("", "18 or older. by continuing you accept the "), run("text-accent", "terms").go("/terms"),
                run("", " and "), run("text-accent", "privacy notes").go("/privacy"), run("", "."),
            ]),
            parts::foot(a),
        ])
    }
}

const MIN: usize = 4;
const MAX: usize = 12;

#[derive(Default)]
pub struct Lock {
    d: Value,
    pin: String,
    msg: String,
    busy: bool,
    forgot: bool,
    password: String,
    wait: f64,
    left: i64,
    ticking: bool,
}
impl Lock {
    fn tick(&mut self, a: &mut App) {
        if self.wait > 0.0 && !self.ticking {
            self.ticking = true;
            a.after_page::<Lock>(1000, |p, a| {
                (p.ticking, p.wait) = (false, (p.wait - 1000.0).max(0.0));
                p.tick(a);
            });
        }
    }
    fn unlock(&mut self, a: &mut App) {
        self.busy = true;
        let b = json!({ "pin": std::mem::take(&mut self.pin) });
        a.api::<Lock>("POST", "/api/pin/unlock", b, |p, a, r| {
            p.busy = false;
            let v = r.json();
            if r.code == 401 {
                a.after(0, |a| a.fresh("/login"));
            } else if v["ok"] == true {
                let to = if s(&p.d, "r").is_empty() { "/" } else { s(&p.d, "r") }.to_string();
                a.after(0, move |a| {
                    a.fresh(&to);
                    a.start();
                });
            } else if r.code == 0 {
                p.msg = "no connection. try again.".into();
            } else {
                p.wait = v["wait"].as_f64().unwrap_or(0.0);
                p.left = v["left"].as_i64().unwrap_or(p.left);
                p.msg = if p.wait > 0.0 { "too many tries".into() } else if p.left > 0 { format!("wrong pin · {} left", p.left) } else { "wrong pin".into() };
                p.tick(a);
            }
        });
    }
    fn reset(&mut self, a: &mut App) {
        if self.password.is_empty() || self.busy {
            return;
        }
        self.busy = true;
        let b = json!({ "password": std::mem::take(&mut self.password) });
        a.api::<Lock>("POST", "/api/pin/reset", b, |p, a, r| {
            p.busy = false;
            if r.ok() {
                a.after(0, |a| a.fresh("/me#pin"));
                return;
            }
            p.wait = r.json()["wait"].as_f64().unwrap_or(p.wait);
            p.msg = "wrong password".into();
            p.tick(a);
        });
    }
}
impl Page for Lock {
    fn data(&mut self, a: &mut App, d: Value) {
        (self.wait, self.left) = (d["wait"].as_f64().unwrap_or(0.0), d["left"].as_i64().unwrap_or(0));
        self.d = d;
        self.tick(a);
    }
    fn typed(&mut self, _: &mut App, _: &str, v: &str) {
        self.password = v.into();
    }
    fn enter(&mut self, a: &mut App, _: &str) {
        self.reset(a);
    }
    fn view(&self, _: &App) -> Node {
        const PAD: &str = "flex h-[58px] items-center justify-center rounded-[14px] border border-line bg-panel text-[19px] text-ink disabled:text-faint";
        const LINK: &str = "mt-5 py-2 text-[12.5px] text-mute";
        let held = self.wait > 0.0;
        let mut v = vec![icon("lock-keyhole", 20.0, "text-mute"), t("display mt-4 text-[22px]", "locked")];
        if self.d["pending"] == true {
            v.push(t("mt-3 text-center text-[13px] leading-[1.6] text-ink-soft", "pin reset is waiting. enter the pin to cancel, or come back in 24 hours."));
        }
        if self.forgot {
            v.push(t("mt-3 text-center text-[13px] leading-[1.6] text-ink-soft", "sign in again and the pin comes off after a day. the password path is instant."));
            if self.d["has_google"] == true {
                v.push(t("btn btn-amber mt-5 w-full", "continue with google").go("/google?reset=pin"));
            }
            if self.d["has_pw"] == true {
                v.push(div("mt-3 flex w-full flex-col gap-2", [
                    field("field", Field { key: "password".into(), value: self.password.clone(), hint: "your account password".into(), kind: 2, ..Default::default() }),
                    t("btn w-full disabled:opacity-50", "remove pin").tap(on(|p: &mut Lock, a| p.reset(a))).off(self.busy || self.password.is_empty()),
                ]));
            }
            v.push(t(LINK, "back to pin").tap(on(|p: &mut Lock, _| p.forgot = false)));
        } else {
            v.push(t("mt-3 text-[13px] text-ink-soft", "enter your pin"));
            let dots = if self.pin.is_empty() { vec![div("h-2 w-2 rounded-full bg-faint", [])] } else { self.pin.chars().map(|_| div("h-2 w-2 rounded-full bg-ink", [])).collect() };
            v.push(div("mt-6 flex h-3 items-center gap-2", dots));
            let wait = if self.wait >= 60_000.0 { format!("{}m", (self.wait / 60_000.0).ceil()) } else { format!("{}s", (self.wait / 1000.0).ceil()) };
            v.push(div("mt-4 h-4", [t("text-[12.5px] text-danger", if held { format!("too many tries · wait {wait}") } else { self.msg.clone() })]));
            let key = |d: char| t(PAD, d.to_string()).tap(on(move |p: &mut Lock, _| {
                if p.pin.len() < MAX {
                    p.msg.clear();
                    p.pin.push(d);
                }
            })).off(held);
            let mut keys: Vec<Node> = ('1'..='9').map(key).collect();
            keys.extend([div("", []), key('0'), div(PAD, [icon("delete", 17.0, "")]).label("delete").tap(on(|p: &mut Lock, _| {
                p.msg.clear();
                p.pin.pop();
            })).off(held)]);
            v.push(div("mt-2 grid w-full grid-cols-3 gap-2.5", keys));
            v.push(t("btn btn-amber mt-5 w-full disabled:opacity-50", if self.busy { "checking…" } else { "unlock" }).tap(on(|p: &mut Lock, a| p.unlock(a))).off(self.pin.len() < MIN || self.busy || held));
            v.push(t(LINK, "forgot pin?").tap(on(|p: &mut Lock, _| p.forgot = true)));
        }
        v.push(t("mt-2 py-2 text-[12.5px] text-faint", "sign out").tap(|a| a.sign_out()));
        div("mx-auto flex min-h-[80vh] max-w-[300px] flex-col items-center justify-center", v)
    }
}

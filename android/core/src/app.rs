//! The app: which screens are open, who is signed in, and the frame around every screen.
use crate::net::{self, Data, Reply};
use crate::ui::*;
use crate::{java, screens, tw::Env};
use serde_json::{Value, json};
use std::any::Any;
use std::collections::HashMap;
use std::sync::Mutex;

pub type Job = Box<dyn FnOnce(&mut App) + Send>;
static JOBS: Mutex<Vec<Job>> = Mutex::new(vec![]);

/// run something on the screen's thread, soon
pub fn post(j: Job) {
    let first = {
        let mut q = JOBS.lock().unwrap();
        q.push(j);
        q.len() == 1
    };
    if first {
        java::wake();
    }
}

#[allow(unused_variables)]
pub trait Page: Any {
    fn view(&self, a: &App) -> Node;
    /// boxes that float above everything
    fn over(&self, a: &App) -> Vec<Node> {
        vec![]
    }
    /// fresh data for this page arrived
    fn data(&mut self, a: &mut App, d: Value) {}
    fn typed(&mut self, a: &mut App, key: &str, v: &str) {}
    fn enter(&mut self, a: &mut App, key: &str) {}
    fn heard(&mut self, a: &mut App, m: &Value) {}
    /// true when it only closed something of its own
    fn back(&mut self, a: &mut App) -> bool {
        false
    }
    fn leave(&mut self, a: &mut App) {}
    /// the page above it closed
    fn shown(&mut self, a: &mut App) {}
    /// a picked photo or file: name, type, bytes
    fn picked(&mut self, a: &mut App, what: &str, name: String, kind: String, bytes: Vec<u8>) {}
    fn scrolled(&mut self, a: &mut App, y: i32, max: i32) {}
    /// a row of photos stopped on this one
    fn slid(&mut self, a: &mut App, at: usize) {}
    /// a dot on this page's tab
    fn news(&self) -> bool {
        false
    }
    /// the conversation this page shows, so its alerts stay quiet
    fn conv(&self) -> &str {
        ""
    }
}

pub struct Open {
    pub path: String,
    pub uid: u32,
    pub page: Option<Box<dyn Page>>,
    pub state: State,
}
#[derive(PartialEq, Clone)]
pub enum State {
    Wait,
    Ready,
    Err(u16, String),
    Offline,
}

#[derive(Default)]
struct Feedback {
    text: String,
    busy: bool,
    sent: bool,
    err: bool,
}

pub struct App {
    pub e: Env,
    pub stack: Vec<Open>,
    pub user: Value,
    pub pin: bool,
    pub focus: String,
    pub dirty: bool,
    pub push: u8, // 0 not known, 1 off, 2 on, 3 blocked, 4 not possible
    pub nag: u8, // the "turn on notifications" box: 1 asking, 2 thanks
    pub call: Option<crate::call::Call>,
    pub call_err: Option<String>,
    pub shown: bool,
    /// the open drop-down, and the one that was open when this tap began
    pub drop: String,
    pub was: String,
    /// where on the screen the tapped thing is: left, top, right, bottom
    pub at: [f32; 4],
    /// small things shared parts remember, by name
    bag: HashMap<String, String>,
    sys_light: bool,
    feedback: Option<Feedback>,
    asking: Option<u32>,
    next: u32,
    timers: HashMap<u32, Box<dyn FnOnce(&mut App)>>,
    left: Option<i64>, // when the app was put away
}

pub fn s<'a>(v: &'a Value, k: &str) -> &'a str {
    v[k].as_str().unwrap_or("")
}

/// `on(|p: &mut Home, a| …)` is a tap that changes the open screen
pub fn on<P: Page>(f: impl Fn(&mut P, &mut App) + Clone + 'static) -> impl Fn(&mut App) + Clone + 'static {
    move |a| a.with(None, |p, a| f(p, a))
}

impl App {
    pub fn new(e: Env, sys_light: bool) -> App {
        let mut a = App {
            e, stack: vec![], user: Value::Null, pin: false, focus: String::new(), dirty: true, push: 0, nag: 0,
            call: None, call_err: None, shown: true, drop: String::new(), was: String::new(), at: [0.0; 4], bag: HashMap::new(), sys_light, feedback: None, asking: None,
            next: 1, timers: HashMap::new(), left: None,
        };
        if let Ok(b) = std::fs::read(net::file("me")) {
            a.user = serde_json::from_slice(&b).unwrap_or_default();
            a.pin = net::file("pin").exists();
        }
        a
    }
    pub fn start(&mut self) {
        if self.signed_in() {
            screens::signed_in(self);
            self.park();
        }
    }
    pub fn signed_in(&self) -> bool {
        self.user.is_object()
    }
    pub fn me(&self) -> &str {
        s(&self.user, "id")
    }

    pub fn get(&self, k: &str) -> &str {
        self.bag.get(k).map_or("", String::as_str)
    }
    pub fn put(&mut self, k: impl Into<String>, v: impl Into<String>) {
        self.bag.insert(k.into(), v.into());
        self.dirty = true;
    }

    // ---- where we are ----

    pub fn path(&self) -> &str {
        self.stack.last().map_or("/", |o| o.path.as_str())
    }
    pub fn here(&self) -> &str {
        self.path().split(['?', '#']).next().unwrap()
    }
    pub fn go(&mut self, to: &str) {
        let to = to.strip_prefix(net::ORIGIN).unwrap_or(to);
        let to = if to.is_empty() { "/" } else { to };
        if !to.starts_with('/') {
            return java::open_link(to);
        }
        self.dirty = true;
        java::hide_keys();
        let p = to.split(['?', '#']).next().unwrap();
        if p == "/google" {
            return self.google(to);
        }
        if to == self.path() && matches!(self.stack.last(), Some(o) if o.state != State::Wait) {
            return self.reload();
        }
        if !self.signed_in() && !screens::is_open(p) {
            let next = format!("/login?next={}", net::enc(to));
            return self.push(&next);
        }
        if screens::is_root(screens::moved(to).split(['?', '#']).next().unwrap()) { self.tab(&screens::moved(to)) } else { self.push(to) }
    }
    /// the main screens stay as you left them; what was opened on top of one closes. back leads to the first
    fn tab(&mut self, to: &str) {
        let base = |p: &str| p.split(['?', '#']).next().unwrap().to_string();
        let main = base(to);
        let (mut keep, gone): (Vec<Open>, Vec<Open>) = std::mem::take(&mut self.stack).into_iter().partition(|o| screens::is_root(&base(&o.path)));
        for mut p in gone.into_iter().filter_map(|o| o.page) {
            p.leave(self);
        }
        for first in ["/", &main] {
            if let Some(i) = keep.iter().position(|o| base(&o.path) == first) {
                let o = keep.remove(i);
                keep.push(o);
            }
        }
        self.stack = keep;
        // a plain tap keeps what was there; a link with a search in it starts over
        let there = self.stack.last().is_some_and(|o| base(&o.path) == main);
        if there && (to == main || self.path() == to) {
            let uid = self.top();
            self.touch(uid, |p, a| p.shown(a));
        } else {
            if there {
                self.pop();
            }
            self.push(to);
        }
        if screens::PLACES.iter().any(|p| p.0 == main) {
            self.put("~find", main);
        }
    }
    /// fetch the chats early: they open at once, and their tab can show a dot
    fn park(&mut self) {
        if self.signed_in() && !self.pin && !self.stack.iter().any(|o| o.path == "/chats") {
            let Some((page, _)) = screens::make(self, "/chats") else { return };
            self.next += 1;
            let uid = self.next;
            self.stack.insert(0, Open { path: "/chats".into(), uid, page: Some(page), state: State::Wait });
            self.load(uid);
        }
    }
    fn push(&mut self, path: &str) {
        let path = &screens::moved(path);
        let Some((page, load)) = screens::make(self, path) else {
            return java::open_link(&format!("{}{path}", net::ORIGIN));
        };
        self.next += 1;
        let uid = self.next;
        self.stack.push(Open { path: path.into(), uid, page: Some(page), state: if load { State::Wait } else { State::Ready } });
        if self.stack.len() > 24 {
            let i = self.stack.iter().position(|o| !screens::is_root(o.path.split(['?', '#']).next().unwrap())).unwrap_or(0);
            let mut o = self.stack.remove(i);
            if let Some(p) = &mut o.page {
                p.leave(self);
            }
        }
        self.dirty = true;
        if load {
            if !self.pin {
                if let Some(d @ Data::Page { .. }) = net::saved(path) {
                    self.arrived(uid, d);
                }
            }
            self.load(uid);
        }
    }
    /// swap the open page for another, so back does not return to it
    pub fn replace(&mut self, to: &str) {
        self.pop();
        self.go(to);
    }
    fn pop(&mut self) {
        if let Some(mut o) = self.stack.pop() {
            if let Some(p) = &mut o.page {
                p.leave(self);
            }
        }
    }
    /// the arrow at the top of a chat: back to its list, however we got here
    pub fn up(&mut self, to: &str) {
        let n = self.stack.len();
        if n > 1 && self.stack[n - 2].path == to {
            self.back();
        } else {
            self.replace(to);
        }
    }
    /// a first message went out, which is when asking about alerts makes sense
    pub fn sent_one(&mut self) {
        if !net::file("sent").exists() {
            let _ = std::fs::write(net::file("sent"), "");
            crate::alerts::nag(self);
        }
    }
    pub fn reload(&mut self) {
        if let Some(o) = self.stack.last_mut() {
            if o.state != State::Ready {
                o.state = State::Wait;
            }
            let uid = o.uid;
            self.load(uid);
        }
    }
    fn load(&mut self, uid: u32) {
        let Some(o) = self.stack.iter().find(|o| o.uid == uid) else { return };
        net::load(o.path.clone(), !self.pin, move |a, d| a.arrived(uid, d));
    }
    fn arrived(&mut self, uid: u32, d: Data) {
        self.dirty = true;
        let Some(i) = self.stack.iter().position(|o| o.uid == uid) else { return };
        match d {
            Data::Page { user, pin, d } => {
                self.set_user(user, pin);
                self.stack[i].state = State::Ready;
                if let Some(mut p) = self.stack[i].page.take() {
                    p.data(self, d);
                    if let Some(o) = self.stack.iter_mut().find(|o| o.uid == uid) {
                        o.page = Some(p);
                    }
                }
            }
            Data::Go(to) => {
                if to.starts_with("/login") || to.starts_with("/lock") {
                    // the cookie died: nothing kept on the phone may still be shown
                    if to.starts_with("/login") {
                        self.set_user(Value::Null, false);
                    }
                    net::forget_pages();
                }
                if to.starts_with("/lock") {
                    while !self.stack.is_empty() {
                        self.pop();
                    }
                    self.push(&to);
                } else if i + 1 == self.stack.len() {
                    self.pop();
                    let to = to.strip_prefix(net::ORIGIN).unwrap_or(&to).to_string();
                    if to.starts_with("/google") { self.go(&to) } else { self.push(&to) }
                }
            }
            Data::Err(c, m) => self.stack[i].state = State::Err(c, m),
            Data::Offline if self.stack[i].state == State::Wait => self.stack[i].state = State::Offline,
            Data::Offline => {}
        }
    }
    pub fn back(&mut self) -> bool {
        self.dirty = true;
        if !std::mem::take(&mut self.drop).is_empty() {
            return true;
        }
        if self.feedback.take().is_some() {
            return true;
        }
        if let Some(uid) = self.stack.last().map(|o| o.uid) {
            if self.touch(uid, |p, a| p.back(a)) == Some(true) {
                return true;
            }
        }
        if self.stack.len() < 2 || self.here() == "/" {
            return false;
        }
        java::hide_keys();
        self.pop();
        let uid = self.top();
        self.touch(uid, |p, a| p.shown(a));
        true
    }

    // ---- who we are ----

    pub fn set_user(&mut self, u: Value, pin: bool) {
        if u == self.user && pin == self.pin {
            return;
        }
        let was = self.me().to_string();
        (self.user, self.pin, self.dirty) = (u, pin, true);
        let _ = if self.user.is_object() { std::fs::write(net::file("me"), self.user.to_string()) } else { std::fs::remove_file(net::file("me")) };
        let _ = if pin { std::fs::write(net::file("pin"), "") } else { std::fs::remove_file(net::file("pin")) };
        if was != self.me() {
            net::ws_close();
            if self.signed_in() {
                screens::signed_in(self);
            }
        }
    }
    /// after signing in or out every kept page is wrong
    pub fn fresh(&mut self, to: &str) {
        net::forget_pages();
        while !self.stack.is_empty() {
            self.pop();
        }
        self.push("/");
        if to != "/" {
            self.go(to);
        }
        self.park();
        self.dirty = true;
    }
    pub fn feedback(&mut self) {
        (self.feedback, self.dirty) = (Some(Feedback::default()), true);
    }
    pub fn sign_out(&mut self) {
        crate::alerts::disable(self); // this account's messages must not keep reaching this phone
        net::send("POST", "/logout".into(), net::Body::None, |a, _| {
            net::set_cookie("session", None);
            a.set_user(Value::Null, false);
            a.fresh("/login");
        });
    }
    /// the site starts google's sign-in with our cookies, the browser shows google, and google's
    /// answer comes back to this app as a link
    fn google(&mut self, to: &str) {
        let back = !net::param(to, "code").is_empty() || !net::param(to, "error").is_empty();
        net::send("GET", to.into(), net::Body::None, move |a, r| match r {
            Some(r) if !back && r.to.starts_with("https://accounts.google.com/") => java::open_link(&r.to),
            Some(r) if (300..400).contains(&r.code) => a.fresh(&r.to),
            Some(r) => {
                a.push("/login");
                a.fail(r.code, "google sign-in did not finish. try again.");
            }
            None => java::toast("no connection. try again."),
        });
    }
    fn fail(&mut self, c: u16, m: &str) {
        if let Some(o) = self.stack.last_mut() {
            o.state = State::Err(c, m.into());
        }
        self.dirty = true;
    }

    // ---- talking to the open page ----

    fn touch<R>(&mut self, uid: u32, f: impl FnOnce(&mut Box<dyn Page>, &mut App) -> R) -> Option<R> {
        let i = self.stack.iter().position(|o| o.uid == uid)?;
        let mut p = self.stack[i].page.take()?;
        let was = self.asking.replace(uid);
        let r = f(&mut p, self);
        self.asking = was;
        match self.stack.iter_mut().find(|o| o.uid == uid) {
            Some(o) => o.page = Some(p),
            None => p.leave(self),
        }
        Some(r)
    }
    pub fn with<P: Page>(&mut self, uid: Option<u32>, f: impl FnOnce(&mut P, &mut App)) {
        let Some(uid) = uid.or(self.stack.last().map(|o| o.uid)) else { return };
        self.dirty = true;
        self.touch(uid, |p, a| {
            if let Some(p) = (p.as_mut() as &mut dyn Any).downcast_mut::<P>() {
                f(p, a);
            }
        });
    }
    fn top(&self) -> u32 {
        self.stack.last().map_or(0, |o| o.uid)
    }
    /// the page now at work, which may be one underneath; else the open one
    pub fn uid(&self) -> u32 {
        self.asking.unwrap_or(self.top())
    }
    /// ask the api; the answer goes to the page that asked, if it is still open
    pub fn api<P: Page>(&mut self, method: &'static str, url: impl Into<String>, body: Value, f: impl FnOnce(&mut P, &mut App, Reply) + Send + 'static) {
        let uid = self.uid();
        let b = if body.is_null() { net::Body::None } else { net::Body::Json(body) };
        net::send(method, url.into(), b, move |a, r| {
            a.with::<P>(Some(uid), |p, a| f(p, a, r.unwrap_or_default()));
        });
    }
    /// ask the api for something no page owns
    pub fn api_any(&mut self, method: &'static str, url: &str, body: Value, f: impl FnOnce(&mut App, Reply) + Send + 'static) {
        net::send(method, url.into(), if body.is_null() { net::Body::None } else { net::Body::Json(body) }, move |a, r| {
            a.dirty = true;
            f(a, r.unwrap_or_default());
        });
    }
    pub fn after(&mut self, ms: u32, f: impl FnOnce(&mut App) + 'static) -> u32 {
        self.next += 1;
        self.timers.insert(self.next, Box::new(f));
        java::timer(self.next, ms);
        self.next
    }
    pub fn after_page<P: Page>(&mut self, ms: u32, f: impl FnOnce(&mut P, &mut App) + 'static) -> u32 {
        let uid = self.uid();
        self.after(ms, move |a| a.with::<P>(Some(uid), f))
    }
    pub fn cancel(&mut self, id: u32) {
        self.timers.remove(&id);
    }
    pub fn timer(&mut self, id: u32) {
        if let Some(f) = self.timers.remove(&id) {
            f(self);
        }
    }
    pub fn drain(&mut self) {
        let q = std::mem::take(&mut *JOBS.lock().unwrap());
        for j in q {
            j(self);
        }
    }

    // ---- what the phone tells us ----

    pub fn typed(&mut self, key: &str, v: &str) {
        self.dirty = true;
        match key {
            // a box whose words live in the bag
            _ if key.starts_with('~') => self.put(key, v),
            "feedback" => {
                if let Some(f) = &mut self.feedback {
                    f.text = v.into();
                }
            }
            _ => {
                let uid = self.top();
                self.touch(uid, |p, a| p.typed(a, key, v));
            }
        }
    }
    pub fn enter(&mut self, key: &str) {
        self.dirty = true;
        let uid = self.top();
        self.touch(uid, |p, a| p.enter(a, key));
    }
    pub fn focused(&mut self, key: &str, on: bool) {
        if on {
            self.focus = key.into();
        } else if self.focus == key {
            self.focus.clear();
        }
        self.dirty = true;
    }
    pub fn slid(&mut self, at: usize) {
        let uid = self.top();
        self.touch(uid, |p, a| p.slid(a, at));
    }
    pub fn picked(&mut self, what: &str, name: String, kind: String, bytes: Vec<u8>) {
        self.dirty = true;
        let uid = self.top();
        self.touch(uid, |p, a| p.picked(a, what, name, kind, bytes));
    }
    pub fn scrolled(&mut self, y: i32, max: i32) {
        let uid = self.top();
        self.touch(uid, |p, a| p.scrolled(a, y, max));
    }
    pub fn heard(&mut self, m: &Value) {
        crate::call::heard(self, m);
        for uid in self.stack.iter().map(|o| o.uid).collect::<Vec<_>>() {
            self.touch(uid, |p, a| p.heard(a, m));
        }
        self.dirty = true;
    }
    pub fn visible(&mut self, on: bool) {
        if on == self.shown {
            return;
        }
        self.shown = on;
        crate::line::tell(crate::line::Do::Shown(on));
        if on {
            let away = self.left.take().map_or(0, |t| net::clock() - t);
            if self.pin && away >= 30 {
                net::set_cookie("pin", None);
                let to = self.path().to_string();
                return self.fresh(&to);
            }
            if self.signed_in() {
                net::ws_open();
                net::ws_drop(json!({ "type": "active", "on": false }));
                net::ws_send(json!({ "type": "active", "on": true }), true);
                if away > 60 {
                    self.reload();
                }
            }
        } else {
            self.left = Some(net::clock());
            // a call keeps its line; otherwise a hidden app costs nothing
            if self.call.is_none() {
                net::ws_close();
            }
        }
    }
    /// the window was closed and opened again while Android kept the app in memory
    pub fn reopened(&mut self) {
        if self.pin {
            self.left = Some(0); // closing it locks it at once
        }
        self.shown = false;
        self.visible(true);
    }
    pub fn resized(&mut self, d: f32, w: f32, h: f32, safe: [f32; 4], light: bool) {
        (self.e.d, self.e.w, self.e.h, self.e.safe, self.sys_light) = (d, w, h, safe, light);
        self.set_light();
        self.dirty = true;
    }
    fn set_light(&mut self) {
        self.e.light = match std::fs::read_to_string(net::file("theme")).as_deref() {
            Ok("light") => true,
            Ok("dark") => false,
            _ => self.sys_light,
        };
        java::bars(self.e.light);
    }
    pub fn flip(&mut self) {
        let _ = std::fs::write(net::file("theme"), if self.e.light { "dark" } else { "light" });
        self.set_light();
        self.dirty = true;
    }

    // ---- the frame: four tabs under a main screen, one arrow above anything else ----

    pub fn view(&self) -> Node {
        if let Some(c) = self.call.as_ref().filter(|c| c.pip) {
            return c.tiny();
        }
        let here = self.here();
        let (root, fit) = (screens::is_root(here), screens::is_fit(here));
        let place = screens::PLACES.iter().any(|p| p.0 == here);
        let typing = !self.focus.is_empty() && self.e.safe[2] == 0.0; // the keyboard is up
        let bar = root && !typing;

        let mut col = vec![];
        if place {
            col.push(div("wrap flex shrink-0 gap-5 pt-2", screens::PLACES.map(|(href, name)| {
                let on = here == href;
                div("relative flex min-h-11 items-center", [
                    t(if on { "text-[17px] font-medium tracking-[-0.02em] text-ink" } else { "text-[17px] font-medium tracking-[-0.02em] text-[#8f897d]" }, name),
                    if on { div("absolute bottom-1 left-0 h-[2px] w-4 rounded-full bg-accent", []) } else { none() },
                ]).go(href)
            })));
        } else if !root && !fit && here != "/lock" {
            col.push(div("flex shrink-0 px-1 pt-1", [div("flex h-11 w-11 items-center justify-center text-ink-soft", [icon("arrow-left", 20.0, "")]).label("back").tap(|a| if !a.back() { a.fresh("/") })]));
        }
        if self.user["is_device"] == true && here == "/chats" {
            col.push(div("wrap flex shrink-0 flex-wrap items-center gap-2 bg-accent-soft py-2 text-[12px] text-ink-soft", [
                t("min-w-0 flex-1", "these chats live only on this phone. link an account to keep them."),
                t("btn btn-amber", "link account").go("/me#link-account"),
            ]));
        }
        let top = self.stack.last();
        let body = match top.map(|o| (&o.state, &o.page)) {
            Some((State::Ready, Some(p))) => p.view(self),
            Some((State::Err(c, m), _)) => screens::error(*c, m),
            Some((State::Offline, _)) => screens::offline(),
            _ => div("flex justify-center py-10", [icon("loader-circle", 22.0, "spin text-mute")]),
        };
        let uid = self.top();
        let foot = if bar { "" } else { "pb-[env(safe-area-inset-bottom)]" };
        col.push(if fit {
            div(format!("min-h-0 flex-1 overflow-hidden {foot}"), [div("wrap h-full", [body])])
        } else {
            let list = div("min-h-0 flex-1 overflow-y-auto", [div(format!("wrap pb-6 {}", if root && !place { "pt-6" } else { "pt-3" }), [body]), div(foot, [])]).key(uid);
            // the one anchor the site links to sits at the foot of its page
            if self.path().ends_with("#link-account") { list.at_end() } else { list }
        });
        if bar {
            let find = Some(self.get("~find")).filter(|x| !x.is_empty()).unwrap_or("/").to_string();
            let news = self.stack.iter().any(|o| o.page.as_ref().is_some_and(|p| p.news()));
            let tab = |name: &'static str, pic: &'static str, to: String, on: bool, dot: bool| div("flex min-h-[54px] flex-1 flex-col items-center justify-center gap-1", [
                div("relative", [
                    icon(pic, 22.0, if on { "text-accent" } else { "text-ink-soft" }),
                    if dot { div("absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-accent", []) } else { none() },
                ]),
                t(if on { "text-[11px] text-ink" } else { "text-[11px] text-ink-soft" }, name),
            ]).label(if dot { "chats, new messages".to_string() } else { name.to_string() }).tap(move |a| {
                java::up("tick", &[], &[]);
                a.go(&to);
            });
            col.push(div("flex shrink-0 border-t border-line pb-[env(safe-area-inset-bottom)]", [
                tab("find", "search", find, place, false),
                tab("list", "plus", "/new".into(), false, false),
                tab("chats", "message-circle", "/chats".into(), here == "/chats", news && here != "/chats"),
                tab("me", "user-round", "/me".into(), here == "/me", false),
            ]));
        }
        let mut root = vec![div("absolute inset-0 flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]", col)];
        if let Some(f) = &self.feedback {
            root.extend(modal("feedback", false, |a| a.feedback = None, feedback(f)));
        }
        if let Some(Open { state: State::Ready, page: Some(p), .. }) = top {
            root.extend(p.over(self));
        }
        if let Some(c) = &self.call {
            root.extend(c.view(self));
        }
        root.extend(screens::prompts(self));
        div("relative w-full h-screen bg-ground", root)
    }
}

/// the dark, blurred sheet behind a floating box; tapping it closes the box
pub fn backdrop(close: impl Fn(&mut App) + 'static) -> Node {
    div("layer anim-fade absolute inset-0 bg-black/70 backdrop-blur-md", []).tap(move |a| {
        close(a);
        a.dirty = true;
    }).key("backdrop")
}

/// src/lib/components/Modal.svelte
pub fn modal(title: impl Into<Str>, wide: bool, close: impl Fn(&mut App) + Clone + 'static, kids: Vec<Node>) -> Vec<Node> {
    let (title, shut) = (title.into(), close.clone());
    let key = title.to_string();
    let size = if wide { "h-[92dvh] w-[min(920px,96vw)]" } else { "w-[min(560px,92vw)]" };
    let body = div("min-h-0 overflow-y-auto", [div("px-4 py-3", kids)]).key(format!("modal {title}"));
    vec![
        backdrop(close.clone()),
        div("layer anim-modal absolute inset-0 flex items-center justify-center px-[16.5px] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]", [
            div(format!("flex max-h-[86dvh] min-w-0 flex-col {size} rounded-[20px] border border-line bg-panel-solid shadow-2xl"), [
                div("flex shrink-0 items-center justify-between gap-4 border-b border-line px-4 py-3", [
                    t("min-w-0 text-[15px] font-medium tracking-[-0.01em]", title),
                    div("-my-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-soft", [icon("x", 17.0, "")]).tap(move |a| {
                        shut(a);
                        a.dirty = true;
                    }).label("close"),
                ]),
                if wide { body.at_end() } else { body },
            ]).tap(|_| {}),
        ]).tap(move |a| {
            close(a);
            a.dirty = true;
        }).key((key, 1)),
    ]
}

/// src/lib/components/Feedback.svelte
fn feedback(f: &Feedback) -> Vec<Node> {
    if f.sent {
        return vec![
            t("text-ink", "thank you for helping make apexlinks better."),
            t("btn mt-4 min-h-11", "done").tap(|a| {
                a.feedback = None;
                a.dirty = true;
            }),
        ];
    }
    let send = |a: &mut App| {
        let here = a.here().to_string();
        let Some(f) = &mut a.feedback else { return };
        (f.busy, f.err, a.dirty) = (true, false, true);
        net::send("POST", "/api/feedback".into(), net::Body::Json(json!({ "text": f.text, "path": here })), |a, r| {
            let Some(f) = &mut a.feedback else { return };
            let ok = r.is_some_and(|r| r.ok());
            (f.busy, f.sent, f.err, a.dirty) = (false, ok, !ok, true);
        });
    };
    vec![div("flex flex-col gap-3", [
        t("text-sm text-ink", "what could we improve?"),
        field("field", Field { key: "feedback".into(), rows: 4, value: f.text.clone(), hint: "tell us what you think…".into(), max: 2000, lines: true, ..Default::default() }),
        t("text-[12px] text-ink-soft", "we’ll receive your feedback and the page you’re on."),
        if f.err { t("text-danger", "could not send feedback. please try again.") } else { none() },
        t("btn btn-amber min-h-11 self-start disabled:opacity-50", if f.busy { "sending…" } else { "send feedback" }).tap(send).off(f.busy || f.text.trim().is_empty()),
    ])]
}

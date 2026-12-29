//! A conversation, with one person (src/lib/components/ChatThread.svelte) or a room
//! (src/routes/~[handle]/+page.svelte). The rows are src/lib/components/MessageRow.svelte.
use super::ask::{self, Ask};
use super::parts::*;
use super::profile::{HasMute, Mute, mute_box, mute_tap};
use super::*;
use crate::app::{modal, on};
use crate::call;
use std::collections::HashMap;
use std::sync::Arc;

type File = Arc<(String, String, Vec<u8>)>; // name, type, bytes

#[derive(Default)]
enum Sheet {
    #[default]
    None,
    Menu(String, [f32; 4]),
    React(String),
    Emoji(usize),
    Sticker,
    Forward(Value),
    About,
    More,
    Edit,
    View(View),
}
#[derive(Default)]
struct View {
    m: Value,
    kind: String,
    name: String,
    src: String,
    caption: String,
    text: String,
    err: String,
    wait: bool,
    bytes: Option<Arc<Vec<u8>>>,
    sound: String,
}

#[derive(Default)]
pub struct Talk {
    room: bool,
    reply: String, // ?reply=<id>
    me: String,
    pub id: String, // the other person, or the room
    pub name: String,
    conv: String,
    g: Value,
    names: HashMap<String, String>,
    msgs: Vec<Value>,
    quoted: HashMap<String, Value>,
    text: String,
    files: Vec<File>,
    going: HashMap<String, File>,
    once: bool,
    replying: Value,
    at: Option<f64>,
    timing: bool,
    online: bool,
    no_more: bool,
    older: bool,
    sheet: Sheet,
    mute: Mute,
    pub ask: Ask,
    // sticker sheet
    q: String,
    mine: Vec<String>,
    found: Vec<String>,
    edit: bool,
    busy: bool,
    err: String,
    timer: u32,
    // forward sheet
    to: Option<Vec<(String, String, bool)>>, // id, name, is a room
    picked: Vec<usize>,
    // room form
    e: Form,
}
#[derive(Default)]
struct Form {
    name: String,
    about: String,
    tag: String,
    tags: Vec<String>,
    p: Place,
    state: String,
}

fn state(k: &str) -> &'static str {
    match k { "p" => "paused", "c" => "closed", _ => "active" }
}

// ---- src/lib/msg.ts ----

fn pending(m: &Value) -> bool {
    m["up"].is_object() && m["up"]["st"] != "e"
}
fn failed(m: &Value) -> bool {
    m["err"] == true || m["up"]["st"] == "e"
}
fn yes(v: &Value) -> bool {
    !(v.is_null() || *v == false || *v == 0 || *v == "")
}
fn burnt(m: &Value, me: &str) -> bool {
    yes(&m["vo"]) && (yes(&m["vd"]) || m["vw"].as_array().is_some_and(|v| v.iter().any(|x| x == me)))
}
fn openable(m: &Value, me: &str) -> bool {
    if yes(&m["dx"]) || pending(m) || failed(m) {
        return false;
    }
    if yes(&m["vo"]) { s(m, "f") != me && !burnt(m, me) } else { yes(&m["im"]) || yes(&m["fl"]) }
}
fn kind(m: &Value) -> &'static str {
    let ty = if m["up"].is_object() { s(&m["up"], "type") } else { s(&m["fl"], "type") };
    match s(m, "vk") {
        "i" => "i", "a" => "a", "f" => "f", "s" => "s", "t" => "t",
        _ if yes(&m["im"]) || ty.starts_with("image/") => "i",
        _ if ty.starts_with("audio/") => "a",
        _ if yes(&m["fl"]) || m["up"].is_object() => "f",
        _ if yes(&m["sk"]) => "s",
        _ => "t",
    }
}
fn called(k: &str) -> &'static str {
    match k { "i" => "photo", "a" => "voice note", "f" => "file", "s" => "sticker", _ => "message" }
}
fn label(m: &Value, me: &str) -> String {
    if m["up"].is_object() {
        return s(&m["up"], "name").into();
    }
    if yes(&m["vo"]) {
        let k = called(if s(m, "vk").is_empty() { "t" } else { s(m, "vk") });
        return if burnt(m, me) { format!("{k} · opened") } else { format!("view once {k}") };
    }
    if yes(&m["fl"]) { s(&m["fl"], "name").into() } else if yes(&m["im"]) { "photo".into() } else { called(kind(m)).into() }
}
fn size_of(m: &Value) -> String {
    match m["up"]["size"].as_f64().or(m["fl"]["size"].as_f64()).unwrap_or(0.0) {
        0.0 => String::new(),
        b if b < 1024.0 => format!("{b}b"),
        b if b < 1048576.0 => format!("{}kb", (b / 1024.0).round()),
        b => format!("{:.1}mb", b / 1048576.0),
    }
}
/// where a sticker's picture is
pub fn sticker(id: &str) -> String {
    if let Some(k) = id.strip_prefix("u:") {
        return format!("/media/{k}");
    }
    if id.starts_with("https://") {
        let host = id[8..].split('/').next().unwrap_or("");
        return if host == "klipy.com" || host.ends_with(".klipy.com") { id.into() } else { String::new() };
    }
    format!("sticker:{id}")
}

impl HasMute for Talk {
    fn mute(&mut self) -> &mut Mute {
        &mut self.mute
    }
}
impl HasPlace for Talk {
    fn place(&mut self) -> &mut Place {
        &mut self.e.p
    }
}

impl Talk {
    pub fn new(path: &str) -> Talk {
        Talk { room: path.starts_with("/~"), reply: net::param(path, "reply"), ..Default::default() }
    }
    fn member(&self) -> bool {
        !self.room || (!self.me.is_empty() && self.g["members"].as_array().is_some_and(|m| m.iter().any(|x| *x == self.me)))
    }
    fn owner(&self) -> bool {
        self.room && !self.me.is_empty() && s(&self.g, "owner") == self.me
    }
    fn who(&self, uid: &str) -> String {
        if !self.room {
            return if uid == self.me { "you".into() } else { self.name.clone() };
        }
        self.names.get(uid).cloned().unwrap_or_else(|| if uid == self.me { "you".into() } else { "someone".into() })
    }
    fn at(&mut self, k: &str, v: &str) -> Option<&mut Value> {
        self.msgs.iter_mut().rev().find(|m| m[k] == v)
    }
    fn patch(&mut self, cid: &str, with: Value) {
        if let (Some(m), Some(w)) = (self.at("cid", cid), with.as_object()) {
            for (k, v) in w {
                m[k] = v.clone();
            }
        }
    }
    fn blank(&self) -> Value {
        json!({ "id": "", "cid": net::uuid(), "f": self.me, "x": "", "d": now() })
    }
    /// "to this person" or "to this room", for the api
    fn addressed(&self, mut b: Value) -> Value {
        b[if self.room { "group" } else { "to" }] = self.id.clone().into();
        b
    }
    fn add(&mut self, a: &mut App, m: Value) {
        if !s(&m, "id").is_empty() && self.msgs.iter().any(|e| e["id"] == m["id"]) {
            return;
        }
        self.msgs.push(m);
        self.quotes(a);
    }
    /// fetch the messages others are answering, when they are not on screen
    fn quotes(&mut self, a: &mut App) {
        let want: Vec<String> = self.msgs.iter().map(|m| s(m, "rp").to_string()).filter(|r| !r.is_empty() && !self.quoted.contains_key(r)).collect();
        for r in want {
            if self.quoted.contains_key(&r) {
                continue;
            }
            let here = self.msgs.iter().find(|m| s(m, "id") == r).cloned();
            let known = here.is_some();
            self.quoted.insert(r.clone(), here.unwrap_or(Value::Null));
            if !known {
                a.api::<Talk>("GET", format!("/api/messages/{r}"), Value::Null, move |p, _, x| {
                    p.quoted.insert(r, x.json()["m"].clone());
                });
            }
        }
    }
    fn read(&self, a: &mut App) {
        if !self.room {
            a.api::<Talk>("POST", "/api/read", json!({ "conv": self.conv, "ts": now() as i64 }), |_, _, _| {});
        }
    }

    // ---- sending ----

    fn post(&mut self, a: &mut App, cid: String, body: Value) {
        let b = self.addressed(body);
        a.api::<Talk>("POST", "/api/send", b, move |p, a, r| {
            if !r.ok() {
                return p.patch(&cid, json!({ "err": true }));
            }
            a.sent_one();
            p.replying = Value::Null;
            let m = &r.json()["m"];
            let mut w = json!({ "id": m["id"], "d": m["ts"] });
            for k in ["rp", "fw"] {
                if yes(&m[k]) {
                    w[k] = m[k].clone();
                }
            }
            p.patch(&cid, w);
        });
    }
    fn send(&mut self, a: &mut App) {
        let body = self.text.trim().to_string();
        if body.is_empty() && self.files.is_empty() {
            return;
        }
        let once = std::mem::take(&mut self.once);
        for f in std::mem::take(&mut self.files) {
            self.send_file(a, f, once, None);
        }
        if body.is_empty() {
            return;
        }
        self.text.clear();
        self.timing = false;
        let rp = self.replying["id"].clone();
        let mut b = json!({ "text": body, "view_once": once });
        if yes(&rp) {
            b["reply_to"] = rp.clone();
        }
        if let Some(at) = self.at.take() {
            b["at"] = (at as i64).into();
            return self.post(a, String::new(), b);
        }
        let mut row = self.blank();
        row["x"] = body.into();
        row["rp"] = rp;
        if once {
            (row["vo"], row["vk"]) = (1.into(), "t".into());
        }
        let cid = s(&row, "cid").to_string();
        self.add(a, row);
        self.post(a, cid, b);
    }
    fn send_file(&mut self, a: &mut App, f: File, once: bool, cid: Option<String>) {
        let up = json!({ "pct": 0, "st": "u", "name": f.0, "size": f.2.len(), "type": f.1, "vo": once });
        let cid = match cid {
            Some(c) => {
                self.patch(&c, json!({ "up": up, "err": false }));
                c
            }
            None => {
                let mut row = self.blank();
                row["up"] = up;
                let c = s(&row, "cid").to_string();
                self.going.insert(c.clone(), f.clone());
                self.add(a, row);
                c
            }
        };
        let (uid, c2) = (a.uid(), cid.clone());
        let step = move |pct: u8| {
            let c = c2.clone();
            crate::app::post(Box::new(move |a| a.with::<Talk>(Some(uid), |p, _| {
                if let Some(m) = p.at("cid", &c).filter(|m| m["up"].is_object()) {
                    m["up"]["pct"] = pct.into();
                }
            })));
        };
        let parts = net::Body::Files(vec![("file", f.0.clone(), f.1.clone(), f.2.clone())]);
        net::upload(if once { "/api/upload?vo=1" } else { "/api/upload" }, parts, step, move |a, r| a.with::<Talk>(Some(uid), |p, a| {
            let v = r.map_or(Value::Null, |r| if r.ok() { r.json() } else { Value::Null });
            if s(&v, "key").is_empty() {
                if let Some(m) = p.at("cid", &cid) {
                    m["up"]["st"] = "e".into();
                }
                return;
            }
            if let Some(m) = p.at("cid", &cid) {
                (m["up"]["pct"], m["up"]["st"]) = (100.into(), "s".into());
            }
            let image = f.1.starts_with("image/");
            let (im, fl) = if image { (v["key"].clone(), Value::Null) } else { (Value::Null, json!({ "key": v["key"], "name": v["name"], "size": v["size"], "type": v["type"] })) };
            let mut b = json!({ "view_once": once });
            b[if image { "image" } else { "file" }] = if image { im.clone() } else { fl.clone() };
            if yes(&p.replying["id"]) {
                b["reply_to"] = p.replying["id"].clone();
            }
            let b = p.addressed(b);
            a.api::<Talk>("POST", "/api/send", b, move |p, a, r| {
                if !r.ok() {
                    if let Some(m) = p.at("cid", &cid) {
                        m["up"]["st"] = "e".into();
                    }
                    return;
                }
                a.sent_one();
                p.replying = Value::Null;
                p.going.remove(&cid);
                let m = &r.json()["m"];
                p.patch(&cid, json!({ "id": m["id"], "d": m["ts"], "up": null, "im": im, "fl": fl, "vo": m["vo"], "vk": m["vk"] }));
            });
        }));
    }
    fn send_sticker(&mut self, a: &mut App, id: &str) {
        self.sheet = Sheet::None;
        let mut row = self.blank();
        row["sk"] = id.into();
        let cid = s(&row, "cid").to_string();
        self.add(a, row);
        self.post(a, cid, json!({ "sticker": id }));
    }
    fn retry(&mut self, a: &mut App, m: Value) {
        let cid = s(&m, "cid").to_string();
        if let Some(f) = self.going.get(&cid).cloned() {
            return self.send_file(a, f, yes(&m["up"]["vo"]) || yes(&m["vo"]), Some(cid));
        }
        self.patch(&cid, json!({ "err": false }));
        let mut b = if yes(&m["sk"]) { json!({ "sticker": m["sk"] }) } else { json!({ "text": m["x"], "view_once": yes(&m["vo"]) }) };
        if yes(&m["rp"]) {
            b["reply_to"] = m["rp"].clone();
        }
        self.post(a, cid, b);
    }

    // ---- what a message can do ----

    fn actions(&self, m: &Value) -> Vec<&'static str> {
        if yes(&m["dx"]) || (pending(m) && !failed(m)) {
            return vec![];
        }
        if failed(m) {
            return vec!["retry", "delete_me"];
        }
        let mine = s(m, "f") == self.me;
        let mut v = vec![];
        if openable(m, &self.me) {
            v.push("open");
        }
        v.push("reply");
        if self.room && !mine {
            v.push("private");
        }
        v.push("react");
        if !yes(&m["vo"]) {
            v.push("forward");
        }
        if yes(&m["x"]) {
            v.push("copy");
        }
        v.push("delete_me");
        if mine || self.owner() {
            v.push("delete_all");
        }
        v
    }
    fn act(&mut self, a: &mut App, what: &str, key: &str) {
        let Some(m) = self.msgs.iter().find(|m| row_key(m) == key).cloned() else { return };
        let id = s(&m, "id").to_string();
        self.sheet = Sheet::None;
        match what {
            "open" => self.open(a, m),
            "reply" => {
                self.replying = m;
                java::focus("say", -1);
            }
            "private" => {
                let to = format!("/chat/{}?reply={id}", s(&m, "f"));
                a.after(0, move |a| a.go(&to));
            }
            "react" => {
                a.put("~emoji", "");
                self.sheet = Sheet::React(id);
            }
            "forward" => {
                self.sheet = Sheet::Forward(m);
                self.picked.clear();
                if self.to.is_none() {
                    a.api::<Talk>("GET", "/api/conversations", Value::Null, |_, a, r| {
                        let mut v: Vec<(String, String, bool)> = r.json()["r"].as_array().into_iter().flatten().filter(|c| yes(&c["peer"])).map(|c| (s(c, "peer").into(), if s(c, "name").is_empty() { s(c, "peer") } else { s(c, "name") }.into(), false)).collect();
                        a.api::<Talk>("GET", "/api/groups?mine=1", Value::Null, move |p, _, r| {
                            v.extend(r.json()["r"].as_array().into_iter().flatten().map(|g| (s(g, "id").into(), s(g, "name").into(), true)));
                            p.to = Some(v);
                        });
                    });
                }
            }
            "copy" => java::up("copy", &[s(&m, "x")], &[]),
            "retry" => self.retry(a, m),
            _ => {
                let all = what == "delete_all";
                if id.is_empty() {
                    self.msgs.retain(|x| row_key(x) != key);
                    return;
                }
                a.api::<Talk>("POST", format!("/api/messages/{id}/delete"), json!({ "scope": if all { "all" } else { "me" } }), move |p, _, r| {
                    if r.ok() {
                        p.gone(&id, all);
                    }
                });
            }
        }
    }
    fn gone(&mut self, id: &str, all: bool) {
        if !all {
            self.msgs.retain(|x| s(x, "id") != id);
            if let Some(q) = self.quoted.get_mut(id) {
                *q = Value::Null;
            }
            return;
        }
        for m in self.msgs.iter_mut().filter(|m| m["id"] == id).chain(self.quoted.get_mut(id).filter(|q| q.is_object())) {
            (m["dx"], m["x"], m["im"], m["fl"]) = (now().into(), "".into(), Value::Null, Value::Null);
        }
    }
    fn react(&mut self, a: &mut App, id: String, e: &str) {
        self.sheet = Sheet::None;
        a.api::<Talk>("POST", format!("/api/messages/{id}/react"), json!({ "emoji": e }), move |p, _, r| {
            if let (true, Some(m)) = (r.ok(), p.at("id", &id)) {
                m["rx"] = r.json()["rx"].clone();
            }
        });
    }
    fn forward(&mut self, a: &mut App) {
        let Sheet::Forward(m) = std::mem::take(&mut self.sheet) else { return };
        for (id, _, room) in self.picked.iter().filter_map(|i| self.to.as_ref()?.get(*i)) {
            let mut b = if yes(&m["sk"]) { json!({ "sticker": m["sk"] }) } else { json!({ "text": m["x"] }) };
            b["forwarded"] = true.into();
            b[if *room { "group" } else { "to" }] = id.clone().into();
            a.api::<Talk>("POST", "/api/send", b, |_, _, r| if !r.ok() { java::toast("not sent. try again.") });
        }
    }

    // ---- src/lib/components/MediaViewer.svelte ----

    fn open(&mut self, a: &mut App, m: Value) {
        let mut v = View { kind: kind(&m).into(), name: s(&m["fl"], "name").into(), caption: s(&m, "x").into(), ..Default::default() };
        let id = s(&m, "id").to_string();
        if yes(&m["vo"]) {
            // opening it spends it: the answer is the only copy there will ever be
            v.wait = true;
            a.api::<Talk>("POST", format!("/api/messages/{id}/view"), Value::Null, move |p, a, r| {
                if r.ok() {
                    if let Some(m) = p.at("id", &id) {
                        let mut vw = m["vw"].as_array().cloned().unwrap_or_default();
                        vw.push(a.me().into());
                        m["vw"] = vw.into();
                    }
                }
                let Sheet::View(v) = &mut p.sheet else { return };
                v.wait = false;
                v.err = match r.code {
                    200..=299 => String::new(),
                    0 => "could not open it — check your connection.".into(),
                    410 => "this one is gone. it could only be opened once.".into(),
                    403 => "you cannot reopen something you sent.".into(),
                    _ => "could not open it.".into(),
                };
                if !r.ok() {
                    return;
                }
                if r.head("content-type").contains("application/json") {
                    let b = r.json();
                    (v.kind, v.text) = (s(&b, "kind").into(), s(&b, "text").into());
                    return;
                }
                let un = |k: &str| String::from_utf8(net::unb64(r.head(k))).unwrap_or_default();
                if !r.head("x-kind").is_empty() {
                    v.kind = r.head("x-kind").into();
                }
                if !un("x-name").is_empty() {
                    v.name = un("x-name");
                }
                v.caption = un("x-caption");
                v.src = format!("blob:{id}");
                if v.kind == "i" {
                    java::bytes_up("blob", &v.src, &r.body);
                }
                v.bytes = Some(Arc::new(r.body));
                if v.kind == "a" {
                    listen(a, v.bytes.clone().unwrap());
                }
            });
        } else {
            let key = if yes(&m["im"]) { s(&m, "im") } else { s(&m["fl"], "key") };
            v.src = format!("/media/{key}?{}={}", if self.room { "g" } else { "u" }, net::enc(&self.id));
            if v.kind == "a" {
                let src = v.src.clone();
                a.api::<Talk>("GET", src, Value::Null, |p, a, r| if let (true, Sheet::View(v)) = (r.ok(), &mut p.sheet) {
                    v.bytes = Some(Arc::new(r.body));
                    listen(a, v.bytes.clone().unwrap());
                });
            }
        }
        v.m = m;
        self.sheet = Sheet::View(v);
    }
    fn close(&mut self) {
        if let Sheet::View(v) = std::mem::take(&mut self.sheet) {
            java::up("sound", &["stop"], &[]);
            java::up("unblob", &[&v.src], &[]);
        }
    }
    /// "save as", through the phone's own file screen
    fn save(&mut self, a: &mut App) {
        let Sheet::View(v) = &self.sheet else { return };
        let name = if v.name.is_empty() { "photo.webp".to_string() } else { v.name.clone() };
        match &v.bytes {
            Some(b) => java::bytes_up("save", &name, b),
            None => a.api::<Talk>("GET", v.src.clone(), Value::Null, move |_, _, r| if r.ok() { java::bytes_up("save", &name, &r.body) } else { java::toast("could not download it.") }),
        }
    }

    // ---- stickers ----

    fn stickers(&mut self, a: &mut App) {
        (self.sheet, self.q, self.found, self.err, self.edit) = (Sheet::Sticker, String::new(), vec![], String::new(), false);
        a.api::<Talk>("GET", "/api/stickers", Value::Null, |p, _, r| p.mine = strings(&r.json()["r"]));
    }
    fn make_sticker(&mut self, a: &mut App, name: String, ty: String, b: Vec<u8>) {
        (self.busy, self.err) = (true, String::new());
        let uid = a.uid();
        net::upload("/api/upload", net::Body::Files(vec![("file", name, ty, b)]), |_| {}, move |a, r| a.with::<Talk>(Some(uid), |p, a| {
            let v = r.as_ref().map_or(Value::Null, |r| r.json());
            if s(&v, "key").is_empty() {
                (p.busy, p.err) = (false, r.map_or("upload failed".into(), |r| r.why("upload failed")));
                return;
            }
            a.api::<Talk>("POST", "/api/stickers", json!({ "key": v["key"] }), |p, _, r| {
                p.busy = false;
                if r.ok() { p.mine = strings(&r.json()["r"]) } else { p.err = "could not save that sticker".into() }
            });
        }));
    }

    // ---- rooms ----

    fn join(&mut self, a: &mut App, how: &'static str) {
        a.api::<Talk>("POST", format!("/api/groups/{}", self.id), json!({ "action": how }), |p, a, r| {
            if r.ok() {
                p.g = r.json()["g"].clone();
                // a guest's first join gives them an account of their own
                if p.me.is_empty() { a.reload() }
            }
        });
    }
    fn edit_room(&mut self) {
        let g = &self.g;
        self.e = Form { name: s(g, "name").into(), about: s(g, "description").into(), tag: String::new(), tags: strings(&g["tags"]), p: Place::of(g, "country", "state", "city"), state: if s(g, "roomState").is_empty() { "a" } else { s(g, "roomState") }.into() };
        self.sheet = Sheet::Edit;
    }
    fn save_room(&mut self, a: &mut App) {
        let e = &self.e;
        let b = json!({ "name": e.name, "description": e.about, "country": e.p.country, "state": e.p.region, "city": e.p.city, "tags": e.tags, "room_state": e.state });
        a.api::<Talk>("PATCH", format!("/api/groups/{}", self.id), b, |p, _, r| {
            if r.ok() {
                p.g = r.json()["g"].clone();
                p.name = s(&p.g, "name").into();
                p.sheet = Sheet::None;
            }
        });
    }
}
/// play it, and keep the clock on screen moving while it plays
fn listen(a: &mut App, b: Arc<Vec<u8>>) {
    java::bytes_up("listen", "", &b);
    fn tick(p: &mut Talk, a: &mut App) {
        if let Sheet::View(v) = &mut p.sheet {
            v.sound = java::text_of("heard", &[], &[]);
            a.after_page::<Talk>(500, tick);
        }
    }
    a.after_page::<Talk>(200, tick);
}
fn strings(v: &Value) -> Vec<String> {
    v.as_array().into_iter().flatten().filter_map(|x| x.as_str().map(String::from)).collect()
}
fn row_key(m: &Value) -> &str {
    if s(m, "cid").is_empty() { s(m, "id") } else { s(m, "cid") }
}

impl Page for Talk {
    fn data(&mut self, a: &mut App, d: Value) {
        let first = self.id.is_empty();
        let old = std::mem::take(&mut self.msgs);
        self.me = a.me().into();
        self.msgs = d["messages"].as_array().cloned().unwrap_or_default();
        // what is still on its way stays
        self.msgs.extend(old.iter().filter(|m| pending(m) || failed(m) || s(m, "id").is_empty()).cloned());
        // and so does what was scrolled back to
        if let (false, Some(d0)) = (first, self.msgs.first().and_then(|m| m["d"].as_f64())) {
            let mut v: Vec<Value> = old.into_iter().filter(|m| m["d"].as_f64().is_some_and(|x| x < d0) && !s(m, "id").is_empty()).collect();
            v.append(&mut self.msgs);
            self.msgs = v;
        }
        if self.room {
            self.g = d["g"].clone();
            call::members(a, &self.id, &self.g["members"]);
            (self.id, self.name, self.conv) = (s(&self.g, "id").into(), s(&self.g, "name").into(), format!("g:{}", s(&self.g, "id")));
            self.names = d["names"].as_object().into_iter().flatten().filter_map(|(k, v)| Some((k.clone(), v.as_str()?.to_string()))).collect();
        } else {
            (self.id, self.name, self.conv) = (s(&d, "peer").into(), s(&d, "peer_name").into(), s(&d, "conv").into());
        }
        (self.mute.on, self.mute.target, self.mute.kind) = (d["muted"] == true, self.id.clone(), if self.room { "r" } else { "u" });
        self.quotes(a);
        self.read(a);
        if let Some(uid) = a.stack.iter().find(|o| o.path == "/chats").map(|o| o.uid) {
            a.with::<super::chats::Chats>(Some(uid), |p, _| p.saw(&self.id));
        }
        if !first {
            return;
        }
        if !self.room {
            net::ws_send(json!({ "type": "watch", "peer": self.id }), true);
            net::ws_send(json!({ "type": "check", "peer": self.id }), true);
            let r = std::mem::take(&mut self.reply);
            if let Some(m) = self.msgs.iter().find(|m| !r.is_empty() && s(m, "id") == r) {
                self.replying = m.clone();
            } else if !r.is_empty() {
                a.api::<Talk>("GET", format!("/api/messages/{r}"), Value::Null, |p, _, r| p.replying = r.json()["m"].clone());
            }
        }
        java::up("unalert", &[&self.conv], &[]);
    }
    fn leave(&mut self, _: &mut App) {
        if !self.room && !self.id.is_empty() {
            net::ws_drop(json!({ "type": "watch", "peer": self.id }));
            net::ws_drop(json!({ "type": "check", "peer": self.id }));
            net::ws_send(json!({ "type": "unwatch", "peer": self.id }), false);
        }
        self.close();
    }
    fn back(&mut self, _: &mut App) -> bool {
        if std::mem::take(&mut self.mute.open) || std::mem::take(&mut self.ask.open) {
            return true;
        }
        let was = !matches!(self.sheet, Sheet::None);
        self.close();
        was
    }
    fn conv(&self) -> &str {
        &self.conv
    }
    fn typed(&mut self, a: &mut App, k: &str, v: &str) {
        *match k {
            "say" => &mut self.text,
            "ask" => &mut self.ask.q,
            "name" => &mut self.e.name,
            "about" => &mut self.e.about,
            "tag" => &mut self.e.tag,
            "city" => &mut self.e.p.city,
            _ => &mut self.q,
        } = v.into();
        if k == "sticker" {
            // one question per pause in typing
            a.cancel(self.timer);
            self.found.clear();
            if !v.trim().is_empty() {
                let u = format!("/api/stickers?q={}", net::enc(v.trim()));
                self.timer = a.after_page::<Talk>(300, move |p, a| {
                    let q = p.q.clone();
                    a.api::<Talk>("GET", u, Value::Null, move |p, _, r| if p.q == q { p.found = strings(&r.json()["r"]) });
                });
            }
        }
    }
    fn enter(&mut self, a: &mut App, k: &str) {
        match k {
            "ask" => ask::send(self, a),
            "tag" => super::rooms::add_tag(&mut self.e.tags, &mut self.e.tag),
            "name" => self.save_room(a),
            _ => {}
        }
    }
    fn picked(&mut self, a: &mut App, what: &str, name: String, ty: String, b: Vec<u8>) {
        if what == "sticker" { self.make_sticker(a, name, ty, b) } else { self.files.push(Arc::new((name, ty, b))) }
    }
    fn heard(&mut self, a: &mut App, m: &Value) {
        let (ty, id, by) = (s(m, "type"), s(m, "id").to_string(), s(m, "from").to_string());
        match ty {
            "ws_down" => self.online = false,
            "presence" if !self.room && s(m, "uid") == self.id => self.online = m["online"] == true,
            "reaction" => if let Some(e) = self.at("id", &id) { e["rx"] = m["rx"].clone() },
            "edit" => {
                let (x, e) = (m["text"].clone(), if yes(&m["e"]) { m["e"].clone() } else { m["ts"].clone() });
                for t in self.msgs.iter_mut().filter(|t| t["id"] == id).chain(self.quoted.get_mut(&id).filter(|q| q.is_object())) {
                    (t["x"], t["e"]) = (x.clone(), e.clone());
                }
            }
            "hide" => self.gone(&id, false),
            "delete" => self.gone(&id, true),
            "viewed" => if let Some(e) = self.at("id", &id) {
                let mut v = e["vw"].as_array().cloned().unwrap_or_default();
                v.push(m["by"].clone());
                e["vw"] = v.into();
                if m["gone"] == true {
                    e["vd"] = now().into();
                }
            },
            "msg" if if self.room { s(m, "group") == self.id } else { by == self.id && !yes(&m["group"]) } => {
                if self.room {
                    self.names.insert(by.clone(), if s(m, "from_name").is_empty() { by.clone() } else { s(m, "from_name").into() });
                }
                let row = json!({ "id": id, "f": by, "x": s(m, "text"), "im": m["image"], "fl": m["file"], "rp": m["reply_msg"], "sk": m["sticker"], "fw": m["fw"], "vo": m["vo"], "vk": m["vk"], "d": m["ts"] });
                self.add(a, row);
                self.read(a);
            }
            _ => {}
        }
    }

    fn view(&self, a: &App) -> Node {
        let dm = !self.room;
        let mut tools = vec![];
        let ring = |video: bool| div("btn btn-icon", [icon(if video { "video" } else { "phone" }, 15.0, "")])
            .label(match (dm, video) { (true, false) => "voice call", (true, true) => "video call", (false, false) => "join the call", _ => "join with video" })
            .tap(on(move |p: &mut Talk, a| call::begin(a, p.room, p.id.clone(), p.name.clone(), p.g["members"].clone(), p.names.clone(), p.online, video)));
        let idle = a.call.is_none();
        if dm || self.member() {
            if idle {
                tools.extend([ring(false), ring(true)]);
            }
            tools.push(div("-mr-2.5 flex h-11 w-11 items-center justify-center text-ink-soft", [icon("ellipsis-vertical", 18.0, "")]).label("more").tap(on(|p: &mut Talk, _| p.sheet = Sheet::More)));
        } else {
            tools.push(t("btn btn-amber", "join").tap(on(|p: &mut Talk, a| p.join(a, "join"))));
        }
        let up = if dm { "/chats" } else { "/rooms" };
        let title = div("flex min-w-0 flex-1 flex-col gap-0.5", [
            t("truncate text-[15px] font-medium tracking-[-0.01em]", self.name.clone()),
            if dm {
                div(if self.online { "flex items-center gap-1.5 text-[12px] text-accent" } else { "flex items-center gap-1.5 text-[12px] text-faint" }, [div(if self.online { "h-1 w-1 rounded-full bg-accent" } else { "h-1 w-1 rounded-full bg-faint" }, []), t("", if self.online { "online" } else { "offline" })])
            } else {
                t("truncate text-[12px] text-faint", format!("{}{}", super::rooms::count(&self.g), if a.call.as_ref().is_some_and(|c| c.is(&self.id)) { " · in call" } else { "" }))
            },
        ]);
        let mut col = vec![div("flex shrink-0 items-center gap-2.5 border-b max-sm:gap-0.5 border-line py-2.5", [
            div("-my-2 -ml-3 flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft", [icon("arrow-left", 18.0, "")]).label("back").tap(move |a| a.up(up)),
            if dm { title.go(profile_url(&self.name, &self.id)) } else { title.tap(on(|p: &mut Talk, _| p.sheet = Sheet::About)) },
            div("flex shrink-0 items-center gap-1.5 max-sm:gap-1", tools),
        ])];
        if let Some(e) = a.call_err.as_ref().filter(|_| idle) {
            col.push(t("shrink-0 border-b border-line py-1.5 text-[11.5px] text-danger", e.clone()));
        }
        // the messages
        let mut v = Vec::with_capacity(self.msgs.len() + 8);
        if !self.no_more && !self.msgs.is_empty() {
            v.push(t("btn btn-ghost mx-auto mb-2 text-[11px] text-mute disabled:opacity-50", if self.older { "loading…" } else { "load older messages" }).tap(on(|p: &mut Talk, a| {
                p.older = true;
                let u = format!("/api/messages?{}={}&before={}", if p.room { "g" } else { "u" }, net::enc(&p.id), p.msgs[0]["d"].as_f64().unwrap_or(0.0) as i64);
                a.api::<Talk>("GET", u, Value::Null, |p, a, r| {
                    p.older = false;
                    if !r.ok() {
                        return;
                    }
                    let mut old = r.json()["r"].as_array().cloned().unwrap_or_default();
                    p.no_more = old.is_empty();
                    old.append(&mut p.msgs);
                    p.msgs = old;
                    p.quotes(a);
                });
            })).off(self.older));
        }
        let mut day = String::new();
        for m in &self.msgs {
            let d = day_label(m["d"].as_f64().unwrap_or(0.0));
            if d != day {
                v.push(t("my-2 self-center rounded-full bg-panel-solid px-2.5 py-1 text-[10px] text-mute", d.clone()));
                day = d;
            }
            v.push(self.row(m));
        }
        if self.room && self.msgs.is_empty() {
            v.push(t("text-[13px] text-faint", "nothing here yet. say the first thing."));
        }
        col.push(div("flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-4", v).key(("thread", a.uid())).at_end());
        if !self.member() {
            col.push(t("shrink-0 border-t border-line py-3 text-[13px] text-faint", "join the room to post."));
            return div("mx-auto flex h-full max-w-[680px] flex-col", col);
        }
        const CROSS: &str = "flex items-center justify-center shrink-0 text-[18px] text-mute";
        if yes(&self.replying) {
            let x = s(&self.replying, "x");
            col.push(div("flex shrink-0 items-center gap-2 border-t border-line px-1 py-1.5 text-[11.5px] text-ink-soft", [
                rich("min-w-0 flex-1 truncate border-l-2 border-accent pl-2", [run("font-medium", self.who(s(&self.replying, "f"))), run("opacity-80", format!(" · {}", if x.is_empty() { "(attachment)" } else { x }))]),
                div(format!("-my-1.5 h-11 w-11 {CROSS}"), [t("", "×")]).label("cancel reply").tap(on(|p: &mut Talk, _| p.replying = Value::Null)),
            ]));
        }
        if self.timing {
            let when = self.at.map_or("pick a time".to_string(), |t| format!("{}, {}", day_label(t), clock(t)));
            col.push(div("flex shrink-0 items-center gap-2 border-t border-line pt-2.5 text-[12px] text-ink-soft", [t("", "send at"), t("field flex-1 text-[16px]", when).tap(|_| java::up("when", &[], &[]))]));
        }
        if !self.files.is_empty() {
            let mut v: Vec<Node> = self.files.iter().enumerate().map(|(i, f)| div("flex max-w-full items-center gap-1.5 rounded-full border border-line bg-panel-solid px-2 py-0.5 text-[11.5px] text-ink-soft", [
                t("min-w-0 truncate", f.0.clone()),
                div(format!("-my-1.5 -mr-2 h-10 w-10 {CROSS}"), [t("", "×")]).label(format!("remove {}", f.0)).tap(on(move |p: &mut Talk, _| { p.files.remove(i); })),
            ])).collect();
            if self.once {
                v.push(t("text-[12px] text-accent", "view once"));
            }
            col.push(div("flex shrink-0 flex-wrap items-center gap-1.5 border-t border-line py-1.5", v));
        }
        let lit = |on: bool| if on { "btn btn-icon border-accent text-accent" } else { "btn btn-icon" };
        const WIDE: &str = "btn btn-icon max-sm:hidden";
        col.push(div("flex shrink-0 items-end gap-1.5 border-t border-line py-2.5", [
            div(lit(!self.files.is_empty()), [icon(if dm { "paperclip" } else { "image" }, 15.0, "")]).label("attach file").tap(|_| java::pick("file", "*/*", true)),
            div(lit(self.once), [icon("eye", 15.0, "")]).label("view once").tap(on(|p: &mut Talk, _| p.once = !p.once)).keep(),
            div(WIDE, [icon("sticker", 15.0, "")]).label("sticker").tap(on(|p: &mut Talk, a| p.stickers(a))),
            div(WIDE, [icon("smile", 15.0, "")]).label("emoji").tap(on(|p: &mut Talk, a| {
                a.put("~emoji", "");
                p.sheet = Sheet::Emoji(java::text_of("cursor", &["say"], &[]).parse().unwrap_or(usize::MAX));
            })),
            field("field max-h-[132px] min-w-0 flex-1 py-2 max-sm:py-[10px] leading-[1.4]", Field { key: "say".into(), value: self.text.clone(), hint: if dm { "write something considered…" } else { "say something to the room…" }.into(), kind: 6, lines: true, ..Default::default() }),
            if dm { div(if self.timing || self.at.is_some() { "btn btn-icon btn-amber max-sm:hidden" } else { WIDE }, [icon("clock", 15.0, "")]).label("schedule send").tap(on(|p: &mut Talk, _| p.timing = !p.timing)) } else { none() },
            div("btn btn-amber btn-icon", [icon("send", 15.0, "")]).label("send message").tap(on(|p: &mut Talk, a| p.send(a))).keep(),
        ]));
        div("mx-auto flex h-full max-w-[680px] flex-col", col)
    }

    fn over(&self, a: &App) -> Vec<Node> {
        let shut = || on(|p: &mut Talk, _| p.close());
        let mut out = mute_box::<Talk>(&self.mute, if self.room { "notifications for this room" } else { "notifications from this person" });
        out.extend(ask::sheet(&self.ask, &self.name));
        out.extend(match &self.sheet {
            Sheet::None => vec![],
            Sheet::Menu(k, at) => self.menu(a, k, at),
            Sheet::React(id) => {
                let id = id.clone();
                modal("react", false, shut(), emoji_box(a, move |a, e| a.with::<Talk>(None, |p, a| p.react(a, id.clone(), e))))
            }
            Sheet::Emoji(at) => {
                let at = *at;
                modal("emoji", false, shut(), emoji_box(a, move |a, e| a.with::<Talk>(None, |p, _| {
                    // the phone counts letters in 16-bit halves
                    let mut u: Vec<u16> = p.text.encode_utf16().collect();
                    let at = at.min(u.len());
                    let e: Vec<u16> = e.encode_utf16().collect();
                    let end = at + e.len();
                    u.splice(at..at, e);
                    (p.text, p.sheet) = (String::from_utf16_lossy(&u), Sheet::None);
                    java::focus("say", end as i32);
                })))
            }
            Sheet::Sticker => modal(if self.room { "sticker" } else { "stickers" }, false, shut(), self.sticker_box()),
            Sheet::Forward(_) => modal("forward to…", false, shut(), self.forward_box()),
            Sheet::About => modal(self.name.clone(), false, shut(), self.about()),
            Sheet::More => self.more(a),
            Sheet::Edit => modal("edit room", false, shut(), self.room_form(a)),
            Sheet::View(v) => vec![self.viewer(v)],
        });
        out
    }
}

// ---- how it looks ----

impl Talk {
    fn row(&self, m: &Value) -> Node {
        let mine = s(m, "f") == self.me;
        let key = row_key(m).to_string();
        let mut v = vec![];
        if self.room && !mine {
            v.push(t("px-1 text-[12px] text-mute", self.who(s(m, "f"))));
        }
        if yes(&m["dx"]) {
            v.push(t("rounded-[14px] border border-line px-3 py-2 text-[13px] italic text-mute", "this message was deleted"));
        } else {
            let mut b = vec![];
            if yes(&m["fw"]) {
                b.push(t("mb-1 text-[12px] opacity-60", "forwarded"));
            }
            let sticky = yes(&m["sk"]);
            if sticky && !yes(&m["vo"]) {
                b.push(img("h-[104px] w-[104px]", sticker(s(m, "sk"))).label(format!("{} sticker", s(m, "sk"))));
            } else {
                if yes(&m["rp"]) {
                    let q = self.quoted.get(s(m, "rp")).unwrap_or(&Value::Null);
                    let who = if q.is_object() { self.who(s(q, "f")) } else if self.room { "someone".into() } else { self.name.clone() };
                    b.push(rich("mb-1.5 truncate border-l-2 border-current/40 pl-2 text-[11.5px] opacity-70", [run("font-medium", who), run("opacity-80", format!(" · {}", if s(q, "x").is_empty() { "original message" } else { s(q, "x") }))]));
                }
                if m["up"].is_object() || yes(&m["im"]) || yes(&m["fl"]) || yes(&m["vo"]) {
                    b.push(div("mb-1.5", self.chip(m)));
                }
                if yes(&m["x"]) {
                    b.push(t("whitespace-pre-wrap", s(m, "x").to_string()));
                }
            }
            let look = if mine { "rounded-[14px_4px_14px_14px] border-accent bg-accent text-accent-ink" } else { "rounded-[4px_14px_14px_14px] border-line bg-panel-solid" };
            let bub = div(format!("w-full px-3 py-2 text-left text-[13.5px] leading-[1.45] {} {}", if sticky { if mine { "text-accent-ink" } else { "" } } else { look }, if sticky { "" } else if pending(m) || failed(m) { "border opacity-60" } else { "border" }), b);
            let menu = move |key: String| on(move |p: &mut Talk, a| {
                if p.msgs.iter().any(|m| row_key(m) == key && !p.actions(m).is_empty()) {
                    p.sheet = Sheet::Menu(key.clone(), a.at);
                }
            });
            v.push(bub.tap(menu(key.clone())).hold(menu(key.clone())));
        }
        if let Some(rx) = m["rx"].as_object().filter(|r| !r.is_empty()) {
            v.push(div("-mt-1 flex flex-wrap gap-1", rx.iter().take(4).map(|(e, u)| {
                let (id, e2) = (s(m, "id").to_string(), e.clone());
                let n = u.as_array().map_or(0, Vec::len);
                div("flex items-center gap-1 rounded-full border border-line bg-panel-solid px-1.5 py-0.5 text-[11px]", [t("", format!("{e} {n}"))])
                    .tap(on(move |p: &mut Talk, a| p.react(a, id.clone(), &e2)))
            }).collect::<Vec<_>>()));
        }
        v.push(div("flex items-center gap-1.5 px-1", if failed(m) {
            vec![t("text-[10.5px] text-danger underline", "not sent — try again").tap(on(move |p: &mut Talk, a| p.act(a, "retry", &key)))]
        } else {
            vec![
                t("text-[9.5px] tabular-nums text-mute whitespace-nowrap", clock(m["d"].as_f64().unwrap_or(0.0))),
                if yes(&m["e"]) { t("text-[9.5px] text-mute", "edited") } else { none() },
                if yes(&m["vo"]) && !yes(&m["dx"]) {
                    let spent = burnt(m, &self.me);
                    div("flex items-center gap-1 text-[9.5px] text-mute", [icon(if spent { "eye-off" } else { "eye" }, 9.0, ""), t("", if spent { if mine { "opened" } else { "gone" } } else if openable(m, &self.me) { "once" } else { "sent" })])
                } else { none() },
            ]
        }));
        div(if mine { "relative flex max-w-[80%] flex-col gap-0.5 sm:max-w-[68%] items-end self-end" } else { "relative flex max-w-[80%] flex-col gap-0.5 sm:max-w-[68%] self-start" }, v)
    }

    /// src/lib/components/Attachment.svelte
    fn chip(&self, m: &Value) -> Vec<Node> {
        let (live, broke, spent, open) = (pending(m), failed(m), burnt(m, &self.me), openable(m, &self.me));
        let pic = if yes(&m["vo"]) { if spent { "eye-off" } else { "eye" } } else { match kind(m) { "i" => "image", "a" => "mic", "s" => "sticker", _ => "file-text" } };
        let key = row_key(m).to_string();
        let mut c = div(if live || broke || spent { "flex w-full min-w-0 items-center gap-2 rounded-[8px] border border-current/20 px-2.5 py-1.5 text-left text-[12px] opacity-60" } else { "flex w-full min-w-0 items-center gap-2 rounded-[8px] border border-current/20 px-2.5 py-1.5 text-left text-[12px]" }, [
            icon(pic, 14.0, ""),
            t("min-w-0 flex-1 truncate", label(m, &self.me)),
            if live { t("shrink-0 tabular-nums opacity-70", if m["up"]["st"] == "s" { "sending".into() } else { format!("{}%", m["up"]["pct"]) }) }
            else if broke { t("shrink-0 text-danger", "not sent") }
            else if !size_of(m).is_empty() { t("shrink-0 opacity-60", size_of(m)) } else { none() },
        ]);
        if open {
            c = c.tap(on(move |p: &mut Talk, a| p.act(a, "open", &key)));
        }
        let mut v = vec![c];
        if live {
            v.push(div("mt-1 h-px w-full overflow-hidden bg-current/15", [div(format!("h-full bg-current/60 w-[{}%]", m["up"]["pct"]), [])]));
        }
        v
    }

    /// src/lib/components/MessageMenu.svelte
    /// everything a chat can do besides calling
    fn more(&self, a: &App) -> Vec<Node> {
        let row = |pic: &'static str, name: &'static str, f: fn(&mut Talk, &mut App)| div("flex min-h-11 items-center gap-3 px-4 text-[14px] text-ink", [icon(pic, 16.0, "text-ink-soft"), t("", name)]).tap(on(move |p: &mut Talk, a| {
            p.sheet = Sheet::None;
            f(p, a);
        }));
        vec![
            div("layer absolute inset-0", []).key("menu-back").tap(on(|p: &mut Talk, _| p.sheet = Sheet::None)),
            div(format!("layer absolute top-[{:.1}px] right-2 w-[200px] flex flex-col overflow-hidden rounded-[16px] border border-line-2 bg-panel-solid py-1.5", a.e.safe[0] + 54.0), [
                row("sparkles", "ask AI", |p, _| p.ask.open = true),
                row(if self.mute.on { "bell" } else { "bell-off" }, if self.mute.on { "unmute" } else { "mute" }, mute_tap::<Talk>),
                if !self.room { none() }
                else if self.owner() { row("pencil", "edit room", |p, _| p.edit_room()) }
                else { row("log-out", "leave room", |p, a| p.join(a, "leave")) },
            ]).key("more"),
        ]
    }
    fn menu(&self, a: &App, key: &str, at: &[f32; 4]) -> Vec<Node> {
        let Some(m) = self.msgs.iter().find(|m| row_key(m) == key) else { return vec![] };
        let items = self.actions(m);
        let h = items.len() as f32 * 44.0 + 8.0;
        let top = if at[3] + h + 8.0 > a.e.h { (at[1] - h - 4.0).max(8.0) } else { at[3] + 4.0 };
        let left = at[0].max(8.0).min(a.e.w - 184.0);
        vec![
            div("layer absolute inset-0", []).key("menu-back").tap(on(|p: &mut Talk, _| p.sheet = Sheet::None)),
            div(format!("layer absolute top-[{top:.1}px] left-[{left:.1}px] w-[176px] flex flex-col overflow-hidden rounded-[12px] border border-line-2 bg-panel-solid py-1"), items.into_iter().map(|id| {
                let (name, pic) = match id {
                    "open" => ("open", "eye"), "reply" => ("reply", "corner-up-left"), "react" => ("react", "smile-plus"), "forward" => ("forward", "forward"),
                    "copy" => ("copy text", "copy"), "private" => ("reply privately", "message-square"), "retry" => ("try again", "rotate-cw"),
                    "delete_me" => ("delete for me", "trash-2"), _ => ("delete for everyone", "trash-2"),
                };
                let key = key.to_string();
                div(if id.starts_with("delete") { "flex min-h-[44px] items-center gap-2.5 px-3 text-left text-[13px] text-danger" } else { "flex min-h-[44px] items-center gap-2.5 px-3 text-left text-[13px] text-ink" }, [icon(pic, 14.0, "opacity-70"), t("", name)])
                    .tap(on(move |p: &mut Talk, a| p.act(a, id, &key)))
            }).collect::<Vec<_>>()).key("menu"),
        ]
    }

    /// src/lib/components/StickerPicker.svelte
    fn sticker_box(&self) -> Vec<Node> {
        const GRID: &str = "grid grid-cols-4 gap-2 sm:grid-cols-6";
        let one = |id: String, name: String| div("w-full rounded-[10px] p-1", [img("aspect-square w-full", sticker(&id))]).label(name).tap(on(move |p: &mut Talk, a| p.send_sticker(a, &id)));
        let q = self.q.trim().to_lowercase();
        let mut v = vec![field("field", Field { key: "sticker".into(), value: self.q.clone(), hint: "search stickers…".into(), kind: 4, ..Default::default() })];
        if self.q.is_empty() {
            v.push(div("flex items-center gap-2", [
                t("eyebrow", "yours"),
                if self.mine.is_empty() { none() } else { t("ml-auto text-[11px] text-mute", if self.edit { "done" } else { "edit" }).tap(on(|p: &mut Talk, _| p.edit = !p.edit)) },
            ]));
            let mut g = vec![div("flex aspect-square flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-line-2 text-mute", [
                if self.busy { icon("loader-circle", 16.0, "spin") } else { icon("plus", 16.0, "") }, t("text-[12px]", "new"),
            ]).label("make a sticker from an image").tap(|_| java::pick("sticker", "image/*", false)).off(self.busy)];
            g.extend(self.mine.iter().map(|k| {
                let key = k.clone();
                div("relative", [
                    one(format!("u:{k}"), "your sticker".into()),
                    if self.edit { div("absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-line bg-panel-solid text-danger", [icon("trash-2", 11.0, "")]).label("delete sticker").tap(on(move |_: &mut Talk, a| {
                        a.api::<Talk>("DELETE", format!("/api/stickers?key={}", net::enc(&key)), Value::Null, |p, _, r| if r.ok() { p.mine = strings(&r.json()["r"]) });
                    })) } else { none() },
                ])
            }));
            v.push(div(GRID, g));
            if !self.err.is_empty() {
                v.push(t("text-[11.5px] text-danger", self.err.clone()));
            }
            v.push(t("eyebrow mt-1", "basics"));
        }
        v.push(div(GRID, rows(5).iter().filter(|r| r[0].contains(&*q) || r[2].contains(&*q)).map(|r| one(r[0].into(), r[0].into())).collect::<Vec<_>>()));
        if !self.found.is_empty() {
            v.push(t("eyebrow mt-1", "powered by klipy").go("https://klipy.com"));
            v.push(div(GRID, self.found.iter().map(|u| one(u.clone(), self.q.clone())).collect::<Vec<_>>()));
        }
        vec![div("flex flex-col gap-3", v)]
    }

    /// src/lib/components/ForwardPicker.svelte
    fn forward_box(&self) -> Vec<Node> {
        let Some(all) = &self.to else { return vec![t("text-[12px] text-faint", "loading…")] };
        let n = self.picked.len();
        vec![div("flex flex-col gap-3", [
            t("btn px-2 py-1 text-[11px]", "select all").tap(on(|p: &mut Talk, _| {
                let n = p.to.as_ref().map_or(0, Vec::len);
                p.picked = if p.picked.len() == n { vec![] } else { (0..n).collect() };
            })),
            div("flex max-h-[320px] flex-col gap-1 overflow-y-auto", all.iter().enumerate().map(|(i, x)| {
                check(self.picked.contains(&i), x.1.clone(), "w-full rounded-[8px] px-2 py-1.5 text-[13.5px]").tap(on(move |p: &mut Talk, _| if p.picked.contains(&i) { p.picked.retain(|x| *x != i) } else { p.picked.push(i) }))
            }).collect::<Vec<_>>()).key("forward"),
            t("btn btn-amber self-end px-4 py-2 text-[13px] disabled:opacity-50", format!("forward to {}", if n > 0 { n.to_string() } else { String::new() })).tap(on(|p: &mut Talk, a| p.forward(a))).off(n == 0),
        ])]
    }

    fn viewer(&self, v: &View) -> Node {
        let once = yes(&v.m["vo"]);
        let name = if v.name.is_empty() { called(&v.kind).to_string() } else { v.name.clone() };
        let shut = on(|p: &mut Talk, _| p.close());
        let mid = if v.wait {
            t("text-[13px] text-mute", "opening…")
        } else if !v.err.is_empty() {
            t("max-w-[320px] text-center text-[13px] text-danger", v.err.clone())
        } else if v.kind == "t" || v.kind == "s" {
            let x = if !v.text.is_empty() { &v.text } else { &v.caption };
            t("max-w-[520px] whitespace-pre-wrap text-[15px] leading-[1.6] text-ink", if x.is_empty() { "(empty)".into() } else { x.clone() })
        } else if v.kind == "i" {
            img("w-full h-full", v.src.clone())
        } else if v.kind == "a" {
            // "playing now total", in seconds
            let n: Vec<i64> = v.sound.split(' ').filter_map(|x| x.parse().ok()).collect();
            let (on_now, at, all) = (n.first() == Some(&1), n.get(1).copied().unwrap_or(0), n.get(2).copied().unwrap_or(0));
            let mm = |s: i64| format!("{}:{:02}", s / 60, s % 60);
            div("flex w-full max-w-[420px] items-center gap-3 rounded-full border border-line bg-panel-solid px-3 py-2", [
                div("flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white", [t("text-[14px]", if on_now { "❚❚" } else { "▶" })]).label(if on_now { "pause" } else { "play" }).tap(|_| java::up("sound", &["flip"], &[])),
                div("h-1 flex-1 overflow-hidden rounded-full bg-line-2", [div(format!("h-full bg-accent w-[{}%]", if all > 0 { at * 100 / all } else { 0 }), [])]),
                t("text-[12px] tabular-nums text-ink-soft", format!("{} / {}", mm(at), mm(all))),
            ])
        } else {
            div("flex flex-col items-center gap-3", [
                t("text-[13px] text-ink-soft", if v.name.is_empty() { "file".into() } else { v.name.clone() }),
                t("btn btn-amber", if once { "save it now — it is not kept" } else { "download" }).tap(on(|p: &mut Talk, a| p.save(a))),
            ])
        };
        div("layer absolute inset-0 flex flex-col bg-ground/95 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]", [
            div("flex shrink-0 items-center gap-3 border-b border-line px-4 py-2.5", [
                t("min-w-0 flex-1 truncate text-[13px] text-ink-soft", if once { format!("view once {}", called(&v.kind)) } else { name }),
                if once || v.src.is_empty() { none() } else { div("btn btn-icon", [icon("download", 15.0, "")]).label("download").tap(on(|p: &mut Talk, a| p.save(a))) },
                div("btn btn-icon", [icon("x", 15.0, "")]).label("close").tap(shut),
            ]),
            div("flex min-h-0 flex-1 items-center justify-center p-4", [mid]),
            if v.caption.is_empty() || v.kind == "t" || v.kind == "s" { none() } else { t("shrink-0 border-t border-line px-4 py-2.5 text-[13.5px] text-ink-soft", v.caption.clone()) },
            if once && v.err.is_empty() && !v.wait { t("shrink-0 px-4 pb-3 text-center text-[11.5px] text-mute", "once you close this, it is gone.") } else { none() },
        ]).key("viewer").tap(|_| {})
    }

    fn about(&self) -> Vec<Node> {
        let g = &self.g;
        let spot = Place::line(g);
        vec![div("flex flex-col gap-4", [
            if s(g, "description").is_empty() { t("text-[14px] text-faint", "no description yet.") } else { t("text-[14.5px] leading-[1.6] text-ink-soft", s(g, "description").to_string()) },
            if spot.is_empty() { none() } else { div("flex items-baseline gap-3", [t("eyebrow w-[100px] shrink-0", "location"), t("text-[14px] text-ink", spot)]) },
            div("flex items-baseline gap-3", [t("eyebrow w-[100px] shrink-0", "members"), t("text-[14px] text-ink", super::rooms::members(g).to_string())]),
            div("flex flex-col gap-1", strings(&g["members"]).into_iter().map(|u| {
                let n = self.names.get(&u).cloned();
                t("text-[14px] text-accent", n.clone().unwrap_or("someone".into())).go(profile_url(n.as_deref().unwrap_or(""), &u))
            }).collect::<Vec<_>>()),
        ])]
    }
    fn room_form(&self, a: &App) -> Vec<Node> {
        let e = &self.e;
        vec![div("flex flex-col gap-3", [
            field("field", Field { key: "name".into(), value: e.name.clone(), hint: "room name".into(), max: 60, ..Default::default() }),
            field("field", Field { key: "about".into(), value: e.about.clone(), hint: "what this room is about (used for search)".into(), lines: true, rows: 2, ..Default::default() }),
            plain_select("w-full", "room state", state(&e.state)).tap(on(|p: &mut Talk, _| {
                choose("active\npaused\nclosed".into(), state(&p.e.state), |a, v| {
                    let v = v[..1].to_string();
                    a.with::<Talk>(None, |p, _| p.e.state = v);
                });
            })),
            tag_box(&e.tags, "tag", &e.tag, false, |a, i| a.with::<Talk>(None, |p, _| { p.e.tags.remove(i); })),
            places::<Talk>(a, &e.p, "no country"),
            div("flex gap-2", [
                t("btn btn-amber px-4 py-2 text-[12px]", "save").tap(on(|p: &mut Talk, a| p.save_room(a))),
                t("btn px-4 py-2 text-[12px] text-red-400", "delete room").tap(on(|p: &mut Talk, a| {
                    let u = format!("/api/groups/{}", p.id);
                    a.api::<Talk>("DELETE", u, Value::Null, |_, a, r| if r.ok() { a.after(0, |a| a.replace("/rooms")); });
                })),
            ]),
        ])]
    }
    pub fn timed(&mut self, ms: f64) {
        self.at = Some(ms);
    }
}

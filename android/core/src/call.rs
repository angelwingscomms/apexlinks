//! Voice and video calls, by the rules in src/lib/call.ts: everyone in a call is connected straight
//! to everyone else, and for each pair the lower id makes the offer. The wires are in line.rs.
use crate::app::{App, post, s};
use crate::line::{self, Do};
use crate::net::{self, Data};
use crate::ui::*;
use crate::{java, voice};
use serde_json::{Value, json};
use std::collections::{HashMap, HashSet};
use std::time::Instant;

#[derive(PartialEq, Clone, Copy)]
enum Phase {
    /// waiting for the phone to allow the microphone, or to learn who is ringing
    Ask,
    Calling,
    Ringing,
    On,
}

pub struct Call {
    room: bool,
    id: String,
    name: String,
    members: Vec<String>,
    names: HashMap<String, String>,
    phase: Phase,
    live: bool, // microphone and wires are open
    links: HashSet<String>,
    peers: Vec<String>, // people whose voice is here, in the order they came
    early: Vec<(String, String)>,
    offer: String,
    want: bool,
    mic: bool,
    cam: bool,
    small: bool,
    err: String,
    since: Option<Instant>,
    pub pip: bool,
}

const VIDEO_FALLBACK: &str = "the camera did not start — you are in with audio only.";
const DENIED: &str = "camera/mic permission was denied — allow it in the phone's settings for this app.";

impl Call {
    fn new(room: bool, id: String, name: String) -> Call {
        Call {
            room, id, name, members: vec![], names: HashMap::new(), phase: Phase::Ask, live: false, links: HashSet::new(), peers: vec![], early: vec![],
            offer: String::new(), want: false, mic: true, cam: false, small: false, err: String::new(), since: None, pip: false,
        }
    }
    pub fn is(&self, id: &str) -> bool {
        self.live && self.id == id
    }
    fn say(&self, to: &str, signal: Value) {
        let ctx = if self.room { format!("room:{}", self.id) } else { "dm".into() };
        net::ws_send(json!({ "type": "signal", "to": to, "signal": signal, "ctx": ctx }), false);
    }
    fn connect(&mut self, who: &str) {
        self.links.insert(who.into());
        line::tell(Do::Offer(who.into()));
        self.give(who);
    }
    /// addresses that came before there was a connection to use them
    fn give(&mut self, who: &str) {
        for (_, c) in self.early.extract_if(.., |e| e.0 == who) {
            line::tell(Do::Ice(who.into(), c));
        }
    }
    fn came(&mut self, who: &str) {
        if !self.peers.iter().any(|p| p == who) {
            self.peers.push(who.into());
        }
        self.phase = Phase::On;
        self.since.get_or_insert_with(Instant::now);
    }
}

/// the phone and camera buttons in a chat or a room
#[allow(clippy::too_many_arguments)]
pub fn begin(a: &mut App, room: bool, id: String, name: String, members: Value, names: HashMap<String, String>, online: bool, video: bool) {
    a.call_err = None;
    if !room && !online {
        a.call_err = Some(format!("{name} is offline — send a message instead."));
        return;
    }
    let mut c = Call::new(room, id, name);
    (c.names, c.want) = (names, video);
    a.call = Some(c);
    if let (Some(c), true) = (&mut a.call, room) {
        c.members = list(&members);
    }
    java::up("mayCall", &[], &[video as i32]);
}
fn list(v: &Value) -> Vec<String> {
    v.as_array().into_iter().flatten().filter_map(|m| m.as_str().map(String::from)).collect()
}
pub fn members(a: &mut App, id: &str, v: &Value) {
    if let Some(c) = a.call.as_mut().filter(|c| c.room && c.id == id) {
        c.members = list(v);
    }
}

/// what the phone said about microphone, camera and window
pub fn said(a: &mut App, k: &str, v: &str) {
    let me = a.me().to_string();
    let Some(c) = &mut a.call else { return };
    match (k, v) {
        ("pip", _) => c.pip = v == "1",
        // the camera is taken or broken
        ("eye", _) => {
            (c.cam, c.err) = (false, VIDEO_FALLBACK.into());
            line::tell(Do::Cam(false));
        }
        // turning the camera on in the middle of a call
        ("call", "0" | "1") if c.live => c.err = DENIED.into(),
        ("call", _) if c.live => {
            c.cam = true;
            line::tell(Do::Cam(true));
        }
        ("call", "0") => {
            end(a);
            a.call_err = Some(DENIED.into());
        }
        _ => {
            c.cam = c.want && v == "2";
            if c.want && !c.cam {
                c.err = VIDEO_FALLBACK.into();
            }
            if line::start(if c.room { format!("room:{}", c.id) } else { "dm".into() }, c.cam).is_err() {
                a.call = None;
                a.call_err = Some("could not start the call.".into());
                return;
            }
            java::up("callOpen", &[], &[]);
            c.live = true;
            let who = c.id.clone();
            if c.room {
                (c.phase, c.since) = (Phase::On, Some(Instant::now()));
                for m in c.members.iter().filter(|m| **m != me) {
                    c.say(m, json!({ "type": "join" }));
                }
            } else if c.offer.is_empty() {
                c.phase = Phase::Calling;
                c.connect(&who);
            } else {
                c.links.insert(who.clone());
                line::tell(Do::Answer(who.clone(), std::mem::take(&mut c.offer)));
                c.give(&who);
                c.came(&who);
            }
            tick(a);
        }
    }
}

/// the clock on the call; it only runs while someone can see it
fn tick(a: &mut App) {
    if a.call.as_ref().is_some_and(|c| c.live) {
        a.dirty |= a.shown;
        a.after(1000, tick);
    }
}

fn end(a: &mut App) {
    let Some(c) = a.call.take() else { return };
    // also said to someone still ringing here, whose site would otherwise go on "calling…" forever
    for who in c.links.iter().chain(Some(&c.id).filter(|_| !c.room && !c.offer.is_empty())) {
        c.say(who, json!({ "type": "bye" }));
    }
    line::stop();
    voice::clear();
    java::up("callOver", &[], &[]);
    a.dirty = true;
    if !a.shown {
        net::ws_close();
    }
}
fn gone(a: &mut App, who: &str) {
    let Some(c) = &mut a.call else { return };
    c.links.remove(who);
    c.peers.retain(|p| p != who);
    c.early.retain(|e| e.0 != who);
    line::tell(Do::Drop(who.into()));
    voice::drop_one(who);
    if !c.room && c.id == who {
        c.offer.clear(); // they hung up first, so there is nobody to say bye to
        end(a);
    }
}
/// a connection died without a goodbye
pub fn lost(who: &str) {
    let who = who.to_string();
    post(Box::new(move |a| {
        gone(a, &who);
        a.dirty = true;
    }));
}

pub fn heard(a: &mut App, m: &Value) {
    if m["type"] == "ws_down" && a.call.as_ref().is_some_and(|c| c.phase != Phase::On) {
        return end(a);
    }
    if m["type"] != "signal" {
        return;
    }
    let (from, ctx, sig) = (s(m, "from").to_string(), s(m, "ctx"), &m["signal"]);
    let me = a.me().to_string();
    let kind = s(sig, "type");
    let ours = |c: &Call| if c.room { ctx.strip_prefix("room:") == Some(&c.id) && c.members.contains(&from) } else { ctx == "dm" && c.id == from };
    let Some(c) = a.call.as_mut().filter(|c| ours(c)) else {
        if ctx == "dm" && kind == "offer" {
            if let Some(c) = &a.call {
                // on another call already
                if c.id != from {
                    net::ws_send(json!({ "type": "signal", "to": from, "signal": { "type": "bye" }, "ctx": "dm" }), false);
                }
            } else {
                ring(a, from, s(&sig["sdp"], "sdp").into());
            }
        }
        return;
    };
    let linked = c.links.contains(&from);
    match kind {
        "join" | "here" if c.live && !linked => {
            if me < from {
                c.connect(&from);
            } else if kind == "join" {
                c.say(&from, json!({ "type": "here" }));
            }
        }
        "offer" if c.live => {
            c.links.insert(from.clone());
            line::tell(Do::Answer(from.clone(), s(&sig["sdp"], "sdp").into()));
            c.give(&from);
            c.came(&from);
        }
        "offer" if !c.room => c.offer = s(&sig["sdp"], "sdp").into(),
        "answer" if linked => {
            line::tell(Do::Answered(from.clone(), s(&sig["sdp"], "sdp").into()));
            c.came(&from);
        }
        "ice" => {
            let addr = s(&sig["candidate"], "candidate").to_string();
            if linked {
                line::tell(Do::Ice(from, addr));
            } else if c.early.len() < 200 {
                c.early.push((from, addr));
            }
        }
        "bye" => gone(a, &from),
        _ => {}
    }
}

/// The site only rings while that chat is open. This rings on any page, so it first checks that the
/// two have talked before and that they are not muted: a stranger cannot make the phone ring.
fn ring(a: &mut App, from: String, sdp: String) {
    let mut c = Call::new(false, from.clone(), String::new());
    c.offer = sdp;
    a.call = Some(c);
    net::load(format!("/chat/{from}"), false, move |a, d| {
        let Some(c) = a.call.as_mut().filter(|c| c.id == from && c.phase == Phase::Ask && !c.offer.is_empty()) else { return };
        match d {
            Data::Page { d, .. } if d["muted"] != true && d["messages"].as_array().is_some_and(|m| !m.is_empty()) => {
                (c.name, c.phase) = (s(&d, "peer_name").into(), Phase::Ringing);
                java::up("ring", &[], &[1]);
                a.dirty = true;
                // nobody is there, or another phone of ours took it: go quiet, and say no bye that would cut that one off
                a.after(60_000, move |a| {
                    if let Some(c) = a.call.as_mut().filter(|c| c.phase == Phase::Ringing) {
                        c.offer.clear();
                        end(a);
                    }
                });
            }
            _ => a.call = None,
        }
    });
}

// ---- the call on the screen, src/lib/components/CallOverlay.svelte ----

/// what is behind the tile until a picture covers it
fn tile(who: &str, name: &str, chip: bool, cls: &str) -> Node {
    let first = |n: &str| n.chars().next().unwrap_or('?').to_lowercase().to_string();
    div(format!("relative overflow-hidden bg-black {cls}"), [
        div("absolute inset-0 flex flex-col items-center justify-center gap-2.5", [
            t("flex h-[clamp(52px,18%,104px)] w-[clamp(52px,18%,104px)] items-center justify-center rounded-full border border-line-2 bg-panel-solid text-[clamp(20px,7vw,38px)] text-ink-soft", first(name)),
        ]),
        if who.is_empty() { none() } else { video(format!("absolute inset-0 {}", cls.split(' ').find(|c| c.starts_with("rounded")).unwrap_or("")), who) },
        if chip && !name.is_empty() { t("layer absolute bottom-1.5 left-1.5 max-w-[calc(100%-12px)] truncate rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] text-ink", name.to_string()) } else { none() },
    ])
}
fn hang(size: f32, cls: &'static str) -> Node {
    div(cls, [icon("phone-off", size, "")]).label("hang up").tap(end)
}

impl Call {
    fn who(&self, p: &str) -> &str {
        if self.room { self.names.get(p).map_or("someone", String::as_str) } else { &self.name }
    }
    fn change(f: impl Fn(&mut Call) + 'static) -> impl Fn(&mut App) + 'static {
        move |a| {
            if let Some(c) = &mut a.call {
                f(c);
            }
        }
    }
    fn first(&self, cls: &str) -> Node {
        let p = self.peers.first();
        tile(p.map_or("", |p| p), p.map_or(&self.name, |p| self.who(p)), false, cls)
    }
    /// the whole app shrunk to a corner of the screen, over other apps
    pub fn tiny(&self) -> Node {
        div("relative w-full h-screen bg-black", [self.first("h-full w-full")])
    }
    pub fn view(&self, a: &App) -> Vec<Node> {
        let sec = self.since.map_or(0, |t| t.elapsed().as_secs());
        let status = match self.phase {
            Phase::Ask => return vec![],
            Phase::Calling => "calling…".into(),
            Phase::Ringing => "incoming call".into(),
            Phase::On if sec >= 3600 => format!("{:02}:{:02}:{:02}", sec / 3600, sec / 60 % 60, sec % 60),
            Phase::On => format!("{}:{:02}", sec / 60, sec % 60),
        };
        if self.phase == Phase::Ringing {
            return vec![div("layer absolute inset-0 flex flex-col items-center justify-center gap-8 bg-ground/98", [
                div("flex flex-col items-center gap-3", [
                    t("flex h-24 w-24 items-center justify-center rounded-full border border-line-2 bg-panel-solid text-[36px] text-ink-soft", self.name.chars().next().unwrap_or('?').to_lowercase().to_string()),
                    t("display text-[26px]", self.name.clone()),
                    t("eyebrow animate-pulse", status),
                ]),
                div("flex items-center gap-10", [
                    div("ctl ctl-end", [icon("phone-off", 22.0, "")]).label("decline").tap(end),
                    div("ctl border-transparent bg-emerald-500 text-white", [icon("phone", 22.0, "")]).label("answer").tap(|_| {
                        java::up("ring", &[], &[0]);
                        java::up("mayCall", &[], &[0]);
                    }),
                ]),
            ]).tap(|_| {}).key("call")];
        }
        if self.small {
            return vec![div("layer absolute bottom-3 right-3 w-[152px] overflow-hidden rounded-[14px] border border-line-2 bg-panel-solid shadow-2xl max-sm:bottom-[calc(58px+env(safe-area-inset-bottom))]", [
                self.first("h-[96px] w-full"),
                div("flex items-center gap-1 px-2 py-1.5", [
                    t("min-w-0 flex-1 truncate text-[11px] text-ink-soft", status),
                    div("text-mute", [icon("maximize-2", 13.0, "")]).label("expand call").tap(Call::change(|c| c.small = false)),
                    hang(14.0, "text-danger"),
                ]),
            ]).tap(Call::change(|c| c.small = false)).key("call small")];
        }
        let n = self.peers.len();
        let grid = if n <= 1 { "grid-cols-1" } else if n == 2 { "grid-cols-1 sm:grid-cols-2" } else { "grid-cols-2" };
        let tiles = if n == 0 { vec![self.first("h-full w-full rounded-[14px]")] } else {
            self.peers.iter().map(|p| tile(p, self.who(p), n > 1, "h-full w-full rounded-[14px]")).collect()
        };
        let flip = |on: bool, icons: [&'static str; 2], says: [&'static str; 2]| div(if on { "ctl" } else { "ctl ctl-off" }, [icon(icons[!on as usize], 20.0, "")]).label(says[!on as usize]);
        let mut v = vec![div("layer absolute inset-0 flex flex-col bg-ground pt-[env(safe-area-inset-top)]", [
            div("flex shrink-0 items-center gap-3 px-4 py-3", [
                div("-m-3 p-3 text-mute", [icon("minimize-2", 16.0, "")]).label("minimize call").tap(Call::change(|c| c.small = true)),
                div("min-w-0", [
                    t("truncate text-[16px]", self.name.clone()),
                    t("truncate text-[11px] tabular-nums text-mute", status),
                ]),
                div("-m-3 ml-auto p-3 text-mute", [icon("picture-in-picture-2", 16.0, "")]).label("picture in picture").tap(|_| java::up("pip", &[], &[])),
            ]),
            if self.err.is_empty() { none() } else { t("shrink-0 px-4 pb-2 text-[12px] text-danger", self.err.clone()) },
            div(format!("relative grid min-h-0 flex-1 gap-1.5 px-1.5 {grid}"), tiles),
            div("flex shrink-0 items-center justify-center gap-3.5 px-4 py-5 pb-[calc(20px+env(safe-area-inset-bottom))]", [
                flip(self.mic, ["mic", "mic-off"], ["mute microphone", "unmute microphone"]).tap(Call::change(|c| {
                    c.mic = !c.mic;
                    java::up("mic", &[], &[c.mic as i32]);
                })),
                flip(self.cam, ["video", "video-off"], ["turn camera off", "turn camera on"]).tap(Call::change(|c| {
                    c.err.clear();
                    if c.cam {
                        c.cam = false;
                        line::tell(Do::Cam(false));
                    } else {
                        java::up("mayCall", &[], &[1]);
                    }
                })),
                hang(20.0, "ctl ctl-end"),
            ]),
        ]).tap(|_| {}).key("call big")];
        if self.cam {
            // Java lets a finger drag this one around
            v.push(div(format!("layer absolute right-3 top-[{}px] h-[132px] w-[99px] overflow-hidden rounded-[14px] border border-line-2 bg-black shadow-xl", 64.0 + a.e.safe[0]), [
                video("absolute inset-0 rounded-[13px]", "me"),
            ]).key("call me"));
        }
        v
    }
}

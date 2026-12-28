//! Every screen, and the small parts they share.
pub mod ask;
pub mod chats;
pub mod door;
pub mod home;
pub mod listing;
pub mod lists;
pub mod me;
pub mod new;
pub mod parts;
pub mod profile;
pub mod rooms;
pub mod talk;
pub mod words;

use crate::app::{App, Page, s};
use crate::ui::*;
use crate::{java, net};
use serde_json::{Value, json};

// ---- every door in the app, as in src/lib/nav.ts ----

pub struct Nav {
    pub href: &'static str,
    pub label: &'static str,
    pub short: &'static str,
    pub icon: &'static str,
    pub line: &'static str,
    pub group: &'static str,
    pub auth: bool,
    pub cta: bool,
    keys: &'static str,
}
const fn nav(href: &'static str, label: &'static str, icon: &'static str, line: &'static str, group: &'static str, keys: &'static str) -> Nav {
    Nav { href, label, short: label, icon, line, group, auth: false, cta: false, keys }
}
static NAV: [Nav; 12] = [
    nav("/", "home", "house", "search for anything you need.", "talk", "search discover start tags interests"),
    Nav { cta: true, ..nav("/new", "list", "plus", "sell or offer something, free.", "you", "sell offer add post listing new") },
    Nav { auth: true, ..nav("/chats", "chats", "message-circle", "direct messages and calls.", "you", "messages dm inbox photos calls") },
    nav("/services", "services", "briefcase-business", "hire someone for a job.", "talk", "work hire freelance offer skills"),
    nav("/products", "products", "package", "buy what people make and sell.", "talk", "product shop sell buy store make"),
    nav("/rooms", "rooms", "messages-square", "group chats and calls by topic.", "talk", "groups communities topics"),
    Nav { short: "me", auth: true, ..nav("/me", "your profile", "user-round", "your profile and settings.", "you", "profile account settings pin tags interests") },
    nav("/blog", "blog", "newspaper", "short guides.", "read", "writing posts news"),
    nav("/about", "about", "info", "who runs this, and where.", "read", "about company contact address press who"),
    nav("/pricing", "pricing", "badge-dollar-sign", "free to use, zero commission.", "read", "price cost free commission"),
    nav("/terms", "terms", "scroll-text", "what is allowed here.", "read", "rules legal age"),
    nav("/privacy", "privacy", "shield-check", "what we keep, and deleting it.", "read", "data delete legal"),
];
pub fn bar() -> impl Iterator<Item = &'static Nav> {
    ["/", "/services", "/products", "/new", "/chats", "/me"].iter().map(|h| NAV.iter().find(|n| n.href == *h).unwrap())
}
pub fn is_active(i: &Nav, here: &str) -> bool {
    if i.href == "/" { here == "/" } else { here.starts_with(i.href) }
}
pub fn nav_search(q: &str) -> Vec<&'static Nav> {
    let n = q.trim().to_lowercase();
    let rank = |i: &Nav| {
        let keys = || i.keys.split(' ');
        if n.is_empty() || i.label.starts_with(&n) { Some(0) }
        else if keys().any(|k| k.starts_with(&n)) { Some(1) }
        else if i.label.contains(&n) { Some(2) }
        else if keys().any(|k| k.contains(&n)) { Some(3) }
        else if i.line.to_lowercase().contains(&n) { Some(4) }
        else if i.href[1..].starts_with(&n) { Some(5) }
        else { None }
    };
    let mut v: Vec<_> = NAV.iter().filter_map(|i| rank(i).map(|r| (r, i))).collect();
    v.sort_by_key(|x| x.0);
    v.into_iter().map(|x| x.1).collect()
}

// ---- which path is which screen ----

/// src/lib/open.ts: what a signed-out visitor may read
pub fn is_open(p: &str) -> bool {
    ["/", "/login", "/lock", "/rooms", "/offline", "/services", "/products", "/contact", "/about", "/pricing", "/docs", "/privacy", "/terms"].contains(&p)
        || ["/products/", "/services/", "/blog", "/~", "/@", "/rooms/", "/groups/", "/user/", "/i/"].iter().any(|x| p.starts_with(x))
}
/// a conversation owns the whole screen and scrolls inside itself
pub fn is_fit(p: &str) -> bool {
    p.strip_prefix("/chat/").or(p.strip_prefix("/@chat/")).or(p.strip_prefix("/~")).is_some_and(|x| !x.is_empty() && !x.contains('/'))
}
pub fn moved(p: &str) -> String {
    match p.split('?').next().unwrap() {
        "/find" | "/~/find" => "/services".into(),
        "/chatbot" | "/~/posts" | "/board" => "/".into(),
        "/~/zones" | "/whatsapp" => "/rooms".into(),
        "/~/chats" => "/chats".into(),
        "/~/items" | "/~/items/create" => "/products".into(),
        _ => p.strip_prefix("/app").filter(|r| r.starts_with('/')).unwrap_or(p).to_string(),
    }
}
/// the screen for a path, and whether it needs its data from the server
pub fn make(a: &mut App, path: &str) -> Option<(Box<dyn Page>, bool)> {
    let p = path.split(['?', '#']).next().unwrap();
    Some(match p {
        "/" => (Box::new(home::Home::new(path)), true),
        "/products" | "/services" => (Box::new(lists::Lists::new(path)), true),
        "/about" | "/contact" | "/docs" | "/pricing" | "/terms" | "/privacy" | "/blog" => (Box::new(words::Words::open(a, path)), false),
        "/login" => (Box::new(door::Login::new(path)), false),
        "/lock" => (Box::new(door::Lock::default()), true),
        "/chats" => (Box::new(chats::Chats::default()), true),
        "/me" => (Box::new(me::Me::default()), true),
        "/new" => (Box::new(new::New::new(path)), true),
        "/rooms" => (Box::new(rooms::Rooms::default()), true),
        _ if p.starts_with("/blog/") && !p.contains('.') => (Box::new(words::Words::open(a, path)), false),
        _ if p.starts_with("/products/") || p.starts_with("/services/") => (Box::new(listing::Listing::new(path)), true),
        // doors that only lead on: the site says where to
        _ if p.starts_with("/user/") || p.starts_with("/i/") => (Box::new(words::Pass), true),
        _ if is_fit(p) => (Box::new(talk::Talk::new(path)), true),
        _ if p.starts_with("/@") && !p.starts_with("/@chat/") => (Box::new(profile::Profile::default()), true),
        _ => return None,
    })
}

/// once an account is on this phone: the live line and alerts
pub fn signed_in(a: &mut App) {
    net::ws_send(json!({ "type": "active", "on": true }), true);
    crate::alerts::sync(a);
    crate::alerts::nag(a);
}

/// news from the phone itself
pub fn said(a: &mut App, k: &str, v: &str) {
    match k {
        "link" => a.go(v),
        "broken" => {
            BROKEN.with(|b| b.borrow_mut().insert(v.into()));
        }
        "place" => place(a, v),
        "yes" => {
            if let Some(f) = ASK.with(|a| a.borrow_mut().take()) {
                f(a);
            }
        }
        "when" => a.with::<talk::Talk>(None, |p, _| p.timed(v.parse().unwrap_or(0.0))),
        "push" => crate::alerts::signed_up(a, v),
        "chose" => {
            if let Some(f) = PICK.with(|a| a.borrow_mut().take()) {
                f(a, v);
            }
        }
        "call" | "eye" | "pip" => crate::call::said(a, k, v),
        "slide" => a.slid(v.parse().unwrap_or(0)),
        _ => {}
    }
    a.dirty = true;
}
thread_local! {
    static BROKEN: std::cell::RefCell<std::collections::HashSet<String>> = Default::default();
}
pub fn broken(url: &str) -> bool {
    BROKEN.with(|b| b.borrow().contains(url))
}
pub fn prompts(a: &App) -> Vec<Node> {
    crate::alerts::prompt(a)
}

// ---- shared parts ----

pub fn error(c: u16, m: &str) -> Node {
    div("mx-auto max-w-xl space-y-5 py-16", [
        t("eyebrow", c.to_string()),
        t("h1", if c == 404 { "this page is not here." } else { "something went wrong." }),
        t("text-base text-ink-soft", m.to_string()),
        div("flex flex-wrap gap-2", [
            t("btn btn-amber min-h-11", "search apexlinks").go("/"),
            t("btn min-h-11", "products").go("/products"),
            t("btn min-h-11", "services").go("/services"),
        ]),
    ])
}
pub fn offline() -> Node {
    div("flex flex-col items-center justify-center min-h-[60vh] p-8 text-center", [
        t("", "You're offline"),
        t("", "apexlinks can't reach the network right now. Your messages will send once you're back online."),
        t("btn mt-4", "try again").tap(|a| a.reload()),
    ])
}
pub fn photo(id: &str, small: bool) -> String {
    format!("/img/{id}{}", if small { ".t" } else { "" })
}
pub fn noun(k: &str) -> &'static str {
    if k == "p" { "product" } else { "service" }
}
fn legal(u: &str) -> bool {
    (1..=54).contains(&u.len()) && u.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_')
}
pub fn profile_url(name: &str, uid: &str) -> String {
    if legal(name) { format!("/@{name}") } else { format!("/user/{uid}") }
}
pub fn chat_url(name: &str, uid: &str) -> String {
    if legal(name) { format!("/@chat/{name}") } else { format!("/chat/{uid}") }
}
pub fn now() -> f64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0.0, |d| d.as_millis() as f64)
}
/// 1234.5 → 1,234.5
pub fn commas(v: f64, places: usize) -> String {
    let s = format!("{v:.places$}");
    let (i, f) = s.split_once('.').map_or((s.as_str(), ""), |p| p);
    let (neg, i) = i.strip_prefix('-').map_or(("", i), |x| ("-", x));
    let mut o = String::new();
    for (n, c) in i.chars().enumerate() {
        if n > 0 && (i.len() - n) % 3 == 0 {
            o.push(',');
        }
        o.push(c);
    }
    format!("{neg}{o}{}{f}", if f.is_empty() { "" } else { "." })
}
pub fn money(v: f64, cu: &str) -> String {
    let sign = match cu {
        "USD" | "CAD" | "AUD" | "NZD" | "MXN" | "ARS" | "COP" | "CLP" | "HKD" | "SGD" | "TWD" | "NAD" | "LRD" => "$",
        "NGN" => "₦", "EUR" => "€", "GBP" | "EGP" => "£", "INR" => "₹", "JPY" | "CNY" => "¥", "KRW" => "₩",
        "BRL" => "R$", "ZAR" => "R", "GHS" => "GH₵", "TRY" => "₺", "UAH" => "₴", "PHP" => "₱", "VND" => "₫", "ILS" => "₪",
        "PLN" => "zł", "CZK" => "Kč", "RON" => "lei", "HUF" => "Ft", "SEK" | "NOK" | "DKK" => "kr", "BWP" => "P", "ZMW" => "ZK",
        "RWF" => "RF", "XOF" => "F\u{202f}CFA", "XAF" => "FCFA", "BDT" => "৳", "IDR" => "Rp", "MYR" => "RM", "THB" => "฿",
        "PKR" | "LKR" | "NPR" => "Rs",
        _ => cu,
    };
    let gap = if sign.chars().last().is_some_and(|c| c.is_alphabetic()) && sign != "R" && sign != "P" || sign == "R" || sign == "P" { "\u{a0}" } else { "" };
    let (neg, v) = if v < 0.0 { ("-", -v) } else { ("", v) };
    format!("{neg}{sign}{gap}{}", commas(v, if v.fract() != 0.0 { 2 } else { 0 }))
}

// ---- near: src/lib/near.ts ----

pub fn km(a: (f64, f64), b: (f64, f64)) -> f64 {
    let r = |d: f64| d.to_radians();
    let q = (r(b.0 - a.0) / 2.0).sin().powi(2) + r(a.0).cos() * r(b.0).cos() * (r(b.1 - a.1) / 2.0).sin().powi(2);
    12742.0 * q.sqrt().asin()
}
pub fn away(d: f64) -> String {
    if d < 1.0 { "under 1 km".into() }
    else if d < 10.0 { let v = (d * 10.0).round() / 10.0; format!("{v} km") }
    else { format!("{} km", commas(d.round(), 0)) }
}
#[derive(Clone, Copy, PartialEq, Default)]
pub enum Sort {
    #[default]
    Best,
    Near,
    Remote,
}
fn spot(v: &Value) -> Option<(f64, f64)> {
    Some((v["lat"].as_f64()?, v["lon"].as_f64()?))
}
pub fn arrange<'a>(ls: &'a Value, here: &Value, by: Sort) -> Vec<(&'a Value, Option<f64>)> {
    let me = spot(here);
    let mut v: Vec<_> = ls.as_array().into_iter().flatten().map(|l| (l, me.zip(spot(&l["g"])).map(|(a, b)| km(a, b)))).collect();
    match by {
        Sort::Remote => v.retain(|x| x.0["r"] == true),
        Sort::Near => {
            v.retain(|x| x.1.is_some());
            v.sort_by(|a, b| a.1.partial_cmp(&b.1).unwrap());
        }
        Sort::Best if me.is_some() => {
            let key = |x: &(&Value, Option<f64>)| {
                let near = x.1.map_or(0.5, |d| (-d / 30.0).exp());
                x.0["sc"].as_f64().unwrap_or(1.0) * if x.0["r"] == true { near.max(0.7) } else { near }
            };
            v.sort_by(|a, b| key(b).total_cmp(&key(a)).then(b.0["d"].as_f64().unwrap_or(0.0).total_cmp(&a.0["d"].as_f64().unwrap_or(0.0))));
        }
        _ => {}
    }
    v
}

/// "near you · nearest · remote", shared by home and the two shelves
#[derive(Default)]
pub struct Near {
    pub here: Value,
    pub by: Sort,
    pub busy: bool,
    pub denied: bool,
}
thread_local! {
    static PLACE: std::cell::RefCell<Option<Box<dyn FnOnce(&mut App, Option<(f64, f64)>)>>> = Default::default();
}
/// ask the phone where it is
pub fn locate(f: impl FnOnce(&mut App, Option<(f64, f64)>) + 'static) {
    PLACE.with(|p| *p.borrow_mut() = Some(Box::new(f)));
    java::up("locate", &[], &[]);
}
fn place(a: &mut App, v: &str) {
    let at = v.split_once(',').and_then(|(x, y)| Some((x.parse().ok()?, y.parse().ok()?)));
    if let Some(f) = PLACE.with(|p| p.borrow_mut().take()) {
        f(a, at);
    }
}
/// keep a shared spot, rounded, so the next page already sorts by it
pub fn remember(at: (f64, f64), pl: &str) {
    let c = |v: f64| (v * 100.0).round() / 100.0;
    net::set_cookie("here", Some(net::enc(&format!("{},{},{pl}", c(at.0), c(at.1)))));
}
/// a name for a spot, from the same service the site asks
pub fn name_place(at: (f64, f64), f: impl FnOnce(&mut App, Value) + Send + 'static) {
    let u = format!("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude={}&longitude={}&localityLanguage=en", at.0, at.1);
    net::send("GET", u, net::Body::None, move |a, r| f(a, r.map_or(Value::Null, |r| r.json())));
}
pub trait HasNear: Page {
    fn near(&mut self) -> &mut Near;
}
pub fn near_bar<P: HasNear>(n: &Near) -> Node {
    let share = |a: &mut App| {
        let uid = a.uid();
        a.with::<P>(None, |p, _| p.near().busy = true);
        locate(move |a, at| {
            let Some(at) = at else {
                return a.with::<P>(Some(uid), |p, _| (p.near().busy, p.near().denied) = (false, true));
            };
            name_place(at, move |a, v| {
                let pl = ["locality", "city", "principalSubdivision"].iter().map(|k| s(&v, k)).find(|x| !x.is_empty()).unwrap_or("").to_string();
                remember(at, &pl);
                a.with::<P>(Some(uid), |p, _| {
                    *p.near() = Near { here: json!({ "lat": at.0, "lon": at.1, "pl": pl }), by: p.near().by, ..Default::default() };
                });
            });
        });
    };
    let set = |by| move |a: &mut App| a.with::<P>(None, |p, _| p.near().by = by);
    let known = n.here.is_object();
    let near = t("", if known { format!("near {}", if s(&n.here, "pl").is_empty() { "you" } else { s(&n.here, "pl") }) } else { "set your location".into() });
    let rough = if n.here["ip"] == true { t("text-mute", "· set exact") } else { none() };
    let seg = |by, label: &'static str| div(if n.by == by { "seg-b seg-on" } else { "seg-b" }, [t("", label)]).tap(set(by));
    div("flex flex-wrap items-center gap-2", [
        div("chip", [if n.busy { icon("loader-circle", 13.0, "spin") } else { icon("map-pin", 13.0, "") }, near, rough]).tap(share),
        div("seg", [seg(Sort::Best, "best match"), if known { seg(Sort::Near, "nearest") } else { none() }]),
        div(if n.by == Sort::Remote { "chip border-accent bg-accent-soft" } else { "chip" }, [t("", "remote or ships")]).tap(set(if n.by == Sort::Remote { Sort::Best } else { Sort::Remote })),
        if n.denied { t("text-[12px] text-mute", "location is off. allow it in your phone’s settings.") } else { none() },
    ])
}

/// src/lib/components/ListingCard.svelte
pub fn listing_card(l: &Value, far: Option<f64>, rough: bool) -> Node {
    let pic = s(&l["ph"], "0");
    let pic = if pic.is_empty() { l["ph"][0].as_str().unwrap_or("") } else { pic };
    let url = photo(pic, true);
    let priced = l["pa"].as_f64().filter(|_| !s(l, "cu").is_empty());
    let pl = s(l, "pl");
    let mut foot = vec![];
    match far.filter(|_| !rough) {
        Some(d) => foot.push(div("flex items-center gap-1 text-ink", [icon("map-pin", 12.0, ""), t("", format!("{}{}{pl}", away(d), if pl.is_empty() { "" } else { " · " }))])),
        None if !pl.is_empty() => foot.push(div("flex items-center gap-1", [icon("map-pin", 12.0, ""), t("", pl.to_string())])),
        _ => {}
    }
    if l["r"] == true {
        foot.push(div("flex items-center gap-1 text-accent", [icon("globe", 12.0, ""), t("", if s(l, "k") == "p" { "ships" } else { "remote" })]));
    }
    foot.push(t("", format!("{} · @{}", noun(s(l, "k")), s(l, "h"))));
    div("card person h-full !flex-row !gap-3.5", [
        if pic.is_empty() || broken(&url) { none() } else { div("thumb", [img("w-full h-full object-cover", url)]) },
        div("flex min-w-0 flex-1 flex-col", [
            div("flex flex-wrap items-baseline justify-between gap-x-3", [
                t("min-w-0 grow basis-[55%] text-[16px] font-medium", s(l, "n").to_string()),
                t(if priced.is_some() { "shrink-0 text-[13px] tabular-nums text-ink" } else { "shrink-0 text-[13px] tabular-nums text-mute" }, priced.map_or("ask price".into(), |p| money(p, s(l, "cu")))),
            ]),
            t("line-clamp-2 mt-1 text-[13px] leading-[1.55] text-ink-soft", s(l, "a").to_string()),
            div("mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-3 text-[12px] text-mute", foot),
        ]),
    ]).go(format!("/{}s/{}", noun(s(l, "k")), s(l, "i")))
}
/// one column on a phone, two when there is room
pub const TWO: &str = "grid grid-cols-1 gap-2.5 sm:grid-cols-2";

/// web addresses inside someone's words become links
pub fn links(text: &str, cls: &'static str) -> Vec<Run> {
    let (mut out, mut rest) = (vec![], text);
    while let Some(i) = [rest.find("https://"), rest.find("http://")].into_iter().flatten().min() {
        let end = rest[i..].find(|c: char| c.is_whitespace() || "<>\"'".contains(c)).map_or(rest.len(), |e| i + e);
        let end = i + rest[i..end].trim_end_matches(['.', ',', ';', ':', '!', '?', ')']).len();
        if i > 0 {
            out.push(run("", rest[..i].to_string()));
        }
        let u = rest[i..end].to_string();
        out.push(if u.len() > 8 { run(cls, u.clone()).go(u) } else { run("", u) });
        rest = &rest[end..];
    }
    if !rest.is_empty() || out.is_empty() {
        out.push(run("", rest.to_string()));
    }
    out
}

// ---- time ----

fn civil(ms: f64) -> (i64, i64, i64) {
    let z = (ms / 86_400_000.0).floor() as i64 + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + (m <= 2) as i64, m, doy - (153 * mp + 2) / 5 + 1)
}
pub fn iso_day(ms: f64) -> String {
    let (y, m, d) = civil(ms);
    format!("{y}-{m:02}-{d:02}")
}
fn local(ms: f64) -> libc::tm {
    let t = (ms / 1000.0) as libc::time_t;
    unsafe {
        let mut o = std::mem::zeroed();
        libc::localtime_r(&t, &mut o);
        o
    }
}
/// "9:41 pm"
pub fn clock(ms: f64) -> String {
    let t = local(ms);
    let h = t.tm_hour;
    format!("{}:{:02} {}", if h % 12 == 0 { 12 } else { h % 12 }, t.tm_min, if h < 12 { "am" } else { "pm" })
}
/// 12/28/2026, as the browser writes a plain date
pub fn date(ms: f64) -> String {
    let t = local(ms);
    format!("{}/{}/{}", t.tm_mon + 1, t.tm_mday, t.tm_year + 1900)
}
const MONTHS: [&str; 12] = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
pub fn day_label(ms: f64) -> String {
    let (a, b) = (local(ms), local(now()));
    let n = |ms: f64, t: &libc::tm| ((ms / 1000.0) as i64 + t.tm_gmtoff as i64).div_euclid(86_400);
    match n(now(), &b) - n(ms, &a) {
        0 => "today".into(),
        1 => "yesterday".into(),
        2..=6 => ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][a.tm_wday as usize].into(),
        _ => format!("{} {}, {}", MONTHS[a.tm_mon as usize], a.tm_mday, a.tm_year + 1900),
    }
}

type Yes = Box<dyn Fn(&mut App)>;
thread_local! {
    static ASK: std::cell::RefCell<Option<Yes>> = Default::default();
}
/// the phone's own yes-or-no box
pub fn confirm(q: &str, yes: impl Fn(&mut App) + 'static) {
    ASK.with(|a| *a.borrow_mut() = Some(Box::new(yes)));
    java::up("confirm", &[q], &[]);
}

type Pick = Box<dyn FnOnce(&mut App, &str)>;
thread_local! {
    static PICK: std::cell::RefCell<Option<Pick>> = Default::default();
}
/// the phone's own list to pick from, one choice a line
pub fn choose(all: String, now: &str, f: impl FnOnce(&mut App, &str) + 'static) {
    PICK.with(|a| *a.borrow_mut() = Some(Box::new(f)));
    java::up("choose", &[&all, now], &[]);
}

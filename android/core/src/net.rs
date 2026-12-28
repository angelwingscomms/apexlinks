//! Talks to the site: the same page data, api and live socket the web app uses.
//! Every call runs on its own thread and hands its answer back to the screen's thread.
use crate::app::{App, Job, post};
use serde_json::{Map, Value};
use std::collections::BTreeMap;
use std::net::TcpStream;
use std::os::fd::AsRawFd;
use std::os::unix::net::UnixStream;
use std::io::{Read, Write};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering::Relaxed};
use std::sync::mpsc::{Receiver, Sender, channel};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};

pub const ORIGIN: &str = "https://apexlinks.org";
/// where requests go; a test build can point at a pretend server instead
const BASE: &str = match option_env!("APEXLINKS_BASE") { Some(b) => b, None => ORIGIN };

static DIR: OnceLock<PathBuf> = OnceLock::new();
static JAR: Mutex<BTreeMap<String, String>> = Mutex::new(BTreeMap::new());

#[derive(Default)]
pub struct Reply {
    pub code: u16,
    pub body: Vec<u8>,
    pub to: String, // where a redirect points
    pub heads: Vec<(String, String)>, // the few headers anyone asks about
}
impl Reply {
    pub fn ok(&self) -> bool {
        (200..300).contains(&self.code)
    }
    pub fn json(&self) -> Value {
        serde_json::from_slice(&self.body).unwrap_or(Value::Null)
    }
    pub fn head(&self, k: &str) -> &str {
        self.heads.iter().find(|h| h.0 == k).map_or("", |h| &h.1)
    }
    /// the reason the server gave, or `or`
    pub fn why(&self, or: &str) -> String {
        let v = self.json();
        [&v["message"], &v["error"], &v["e"]].iter().find_map(|v| v.as_str()).filter(|s| !s.is_empty()).unwrap_or(or).to_string()
    }
}

pub fn start(dir: &str) {
    let _ = rustls::crypto::ring::default_provider().install_default();
    let _ = DIR.set(dir.into());
    let _ = std::fs::create_dir_all(format!("{dir}/pages"));
    if let Ok(b) = std::fs::read(format!("{dir}/cookies")) {
        *JAR.lock().unwrap() = serde_json::from_slice(&b).unwrap_or_default();
    }
}
pub fn file(name: &str) -> PathBuf {
    DIR.get().unwrap().join(name)
}

fn agent() -> &'static ureq::Agent {
    static A: OnceLock<ureq::Agent> = OnceLock::new();
    A.get_or_init(|| {
        ureq::Agent::config_builder()
            .http_status_as_error(false)
            .max_redirects(0)
            .max_redirects_will_error(false)
            .timeout_global(Some(Duration::from_secs(60)))
            .timeout_connect(Some(Duration::from_secs(12)))
            .max_idle_age(Duration::from_secs(50))
            .user_agent("apexlinks-android/2")
            .build()
            .into()
    })
}

/// seconds since the phone was switched on, sleep included
pub fn clock() -> i64 {
    let mut t = libc::timespec { tv_sec: 0, tv_nsec: 0 };
    unsafe { libc::clock_gettime(libc::CLOCK_BOOTTIME, &mut t) };
    t.tv_sec as i64
}
pub fn cookie(k: &str) -> Option<String> {
    JAR.lock().unwrap().get(k).cloned()
}
pub fn set_cookie(k: &str, v: Option<String>) {
    let mut j = JAR.lock().unwrap();
    match v {
        Some(v) => j.insert(k.into(), v),
        None => j.remove(k),
    };
    // "the pin was typed" is never written down: a new start is a locked one, as on the site
    let keep: BTreeMap<_, _> = j.iter().filter(|c| c.0 != "pin").collect();
    let tmp = file("cookies.new");
    if std::fs::write(&tmp, serde_json::to_vec(&keep).unwrap()).is_ok() {
        let _ = std::fs::rename(tmp, file("cookies"));
    }
}
fn cookies() -> String {
    JAR.lock().unwrap().iter().map(|(k, v)| format!("{k}={v}")).collect::<Vec<_>>().join("; ")
}

pub enum Body {
    None,
    Json(Value),
    Form(Vec<(&'static str, String)>),
    /// name, file name, type, bytes
    Files(Vec<(&'static str, String, String, Vec<u8>)>),
}

/// one request, start to finish, on the calling thread
pub fn call(method: &str, url: &str, body: Body) -> Option<Reply> {
    whole(ask(method, url, body, None)?)
}
fn whole(mut res: ureq::http::Response<ureq::Body>) -> Option<Reply> {
    let to = res.headers().get("location").and_then(|v| v.to_str().ok()).unwrap_or("").to_string();
    let heads = res.headers().iter().filter(|h| h.0 == "content-type" || h.0.as_str().starts_with("x-")).map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string())).collect();
    let code = res.status().as_u16();
    let body = res.body_mut().with_config().limit(64 << 20).read_to_vec().ok()?;
    Some(Reply { code, body, to, heads })
}
/// counts bytes as they leave
struct Count<'a> {
    b: &'a [u8],
    all: usize,
    was: u8,
    step: &'a dyn Fn(u8),
}
impl Read for Count<'_> {
    fn read(&mut self, o: &mut [u8]) -> std::io::Result<usize> {
        let n = self.b.read(o)?;
        let pct = ((self.all - self.b.len()) * 100 / self.all.max(1)) as u8;
        if pct != self.was {
            self.was = pct;
            (self.step)(pct);
        }
        Ok(n)
    }
}
fn ask(method: &str, url: &str, body: Body, step: Option<&dyn Fn(u8)>) -> Option<ureq::http::Response<ureq::Body>> {
    let ours = url.starts_with('/') || url.starts_with(ORIGIN);
    let full = if url.starts_with('/') { format!("{BASE}{url}") } else { url.into() };
    let (kind, bytes) = match body {
        Body::None => (String::new(), vec![]),
        Body::Json(v) => ("application/json".into(), v.to_string().into_bytes()),
        Body::Form(f) => {
            ("application/x-www-form-urlencoded".into(), f.iter().map(|(k, v)| format!("{k}={}", enc(v))).collect::<Vec<_>>().join("&").into_bytes())
        }
        Body::Files(f) => {
            let b = "x2x2x2x2apexlinks";
            let mut o = vec![];
            for (name, file, kind, data) in f {
                let file = file.replace(['"', '\r', '\n'], "_");
                o.extend(format!("--{b}\r\ncontent-disposition: form-data; name=\"{name}\"; filename=\"{file}\"\r\ncontent-type: {kind}\r\n\r\n").bytes());
                o.extend(data);
                o.extend(b"\r\n");
            }
            o.extend(format!("--{b}--\r\n").bytes());
            (format!("multipart/form-data; boundary={b}"), o)
        }
    };
    let mut r = ureq::http::Request::builder().method(method).uri(&full).header("accept", "application/json, */*;q=0.5");
    if ours {
        r = r.header("cookie", cookies()).header("origin", ORIGIN).header("x-sveltekit-action", "true");
    }
    if !kind.is_empty() {
        r = r.header("content-type", kind);
    }
    let res = if method == "GET" || method == "DELETE" && bytes.is_empty() {
        agent().run(r.body(()).ok()?)
    } else if let Some(step) = step {
        let mut c = Count { b: &bytes, all: bytes.len(), was: 0, step };
        agent().run(r.header("content-length", bytes.len()).body(ureq::SendBody::from_reader(&mut c)).ok()?)
    } else {
        agent().run(r.body(&bytes[..]).ok()?)
    };
    let res = res.ok()?;
    if ours {
        for c in res.headers().get_all("set-cookie") {
            let c = c.to_str().unwrap_or("");
            let mut p = c.split(';').map(str::trim);
            let Some((k, v)) = p.next().and_then(|x| x.split_once('=')) else { continue };
            let gone = v.is_empty() || p.any(|a| a.to_ascii_lowercase() == "max-age=0");
            if cookie(k).as_deref() != Some(v) || gone {
                set_cookie(k, (!gone).then(|| v.into()));
            }
        }
    }
    Some(res)
}
/// send files and say how far along they are
pub fn upload(url: &'static str, body: Body, step: impl Fn(u8) + Send + 'static, done: impl FnOnce(&mut App, Option<Reply>) + Send + 'static) {
    spawn(move || {
        let r = ask("POST", url, body, Some(&step)).and_then(whole);
        post(Box::new(move |a| done(a, r)));
    });
}
/// an answer that comes line by line; None marks its end
pub fn stream(url: &'static str, body: Value, line: impl Fn(&mut App, Option<&str>) + Send + Sync + 'static) {
    let line = Arc::new(line);
    spawn(move || {
        if let Some(res) = ask("POST", url, Body::Json(body), None).filter(|r| r.status().is_success()) {
            for l in std::io::BufRead::lines(std::io::BufReader::new(res.into_body().into_reader())).map_while(Result::ok) {
                let f = line.clone();
                post(Box::new(move |a| f(a, Some(&l))));
            }
        }
        post(Box::new(move |a| line(a, None)));
    });
}
/// url-safe base64, as the site writes it
pub fn unb64(s: &str) -> Vec<u8> {
    let (mut o, mut acc, mut n) = (Vec::with_capacity(s.len() * 3 / 4), 0u32, 0);
    for c in s.bytes() {
        let v = match c {
            b'A'..=b'Z' => c - b'A',
            b'a'..=b'z' => c - b'a' + 26,
            b'0'..=b'9' => c - b'0' + 52,
            b'-' | b'+' => 62,
            b'_' | b'/' => 63,
            _ => continue,
        };
        acc = acc << 6 | v as u32;
        n += 6;
        if n >= 8 {
            n -= 8;
            o.push((acc >> n) as u8);
        }
    }
    o
}
pub fn b64(b: &[u8]) -> String {
    const A: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    b.chunks(3).flat_map(|c| {
        let v = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        (0..=c.len()).map(move |i| A[(v >> (18 - 6 * i) & 63) as usize] as char)
    }).collect()
}

pub fn spawn(f: impl FnOnce() + Send + 'static) {
    let _ = std::thread::Builder::new().stack_size(512 << 10).spawn(f);
}

/// `done` gets None when there is no connection
pub fn send(method: &'static str, url: String, body: Body, done: impl FnOnce(&mut App, Option<Reply>) + Send + 'static) {
    spawn(move || {
        let r = call(method, &url, body);
        post(Box::new(move |a| done(a, r)));
    });
}

pub fn enc(s: &str) -> String {
    s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect()
}
pub fn dec(s: &str) -> String {
    let (b, mut o, mut i) = (s.as_bytes(), vec![], 0);
    while i < b.len() {
        match (b[i], s.get(i + 1..i + 3).and_then(|h| u8::from_str_radix(h, 16).ok())) {
            (b'%', Some(v)) => {
                o.push(v);
                i += 2;
            }
            (b'+', _) => o.push(b' '),
            (c, _) => o.push(c),
        }
        i += 1;
    }
    String::from_utf8_lossy(&o).into_owned()
}
/// one value from the ?a=b part of a path
pub fn param(path: &str, k: &str) -> String {
    let q = path.split_once('?').map_or("", |p| p.1).split('#').next().unwrap();
    q.split('&').filter_map(|p| p.split_once('=')).find(|p| p.0 == k).map_or(String::new(), |p| dec(p.1))
}

/// what a page's server code answered
pub enum Data {
    Page { user: Value, pin: bool, d: Value },
    Go(String),
    Err(u16, String),
    Offline,
}

fn page_url(path: &str) -> String {
    let path = path.split('#').next().unwrap();
    let (p, q) = path.split_once('?').unwrap_or((path, ""));
    format!("{}/__data.json{}{q}", p.trim_end_matches('/'), if q.is_empty() { "" } else { "?" })
}
fn page_file(path: &str) -> PathBuf {
    file(&format!("pages/{:x}", crate::ui::hash(&path)))
}

/// the copy kept from last time, so a screen opens before the network answers
pub fn saved(path: &str) -> Option<Data> {
    std::fs::read(page_file(path)).ok().map(|b| read(200, &b, ""))
}
pub fn forget_pages() {
    for f in std::fs::read_dir(file("pages")).into_iter().flatten().flatten() {
        let _ = std::fs::remove_file(f.path());
    }
}
/// `keep` false when an app lock is on: nothing may sit on disk
pub fn load(path: String, keep: bool, done: impl FnOnce(&mut App, Data) + Send + 'static) {
    spawn(move || {
        let d = match call("GET", &page_url(&path), Body::None) {
            None => Data::Offline,
            Some(r) => {
                let d = read(r.code, &r.body, &r.to);
                if keep && matches!(d, Data::Page { pin: false, .. }) {
                    let _ = std::fs::write(page_file(&path), &r.body);
                }
                d
            }
        };
        post(Box::new(move |a| done(a, d)));
    });
}

fn read(code: u16, body: &[u8], to: &str) -> Data {
    if (300..400).contains(&code) {
        return Data::Go(to.into());
    }
    // later lines carry the slow parts of a page, by number
    let mut lines = body.split(|b| *b == b'\n').filter(|l| !l.is_empty()).filter_map(|l| serde_json::from_slice::<Value>(l).ok());
    let Some(v) = lines.next() else { return Data::Err(code, "something went wrong".into()) };
    let late: Vec<Value> = lines.collect();
    match v["type"].as_str() {
        Some("redirect") => Data::Go(v["location"].as_str().unwrap_or("/").into()),
        Some("data") => {
            let mut d = Value::Null;
            let mut top = Value::Null;
            for (i, n) in v["nodes"].as_array().into_iter().flatten().enumerate() {
                match n["type"].as_str() {
                    Some("data") if i == 0 => top = devalue(&n["data"], &late),
                    Some("data") => d = devalue(&n["data"], &late),
                    Some("error") => {
                        let s = n["status"].as_u64().unwrap_or(500) as u16;
                        return Data::Err(s, n["error"]["message"].as_str().unwrap_or("something went wrong").into());
                    }
                    _ => {}
                }
            }
            Data::Page { user: top["user"].clone(), pin: top["pin_on"] == true, d }
        }
        _ => Data::Err(code, v["message"].as_str().unwrap_or("something went wrong").into()),
    }
}

/// sveltekit sends a flat list where every value is the number of another entry
pub fn devalue(d: &Value, late: &[Value]) -> Value {
    fn at(a: &[Value], i: &Value, late: &[Value], deep: u8) -> Value {
        let Some(n) = i.as_i64() else { return i.clone() };
        let (Some(v), true) = (a.get(n as usize).filter(|_| n >= 0), deep < 64) else { return Value::Null };
        let go = |i: &Value| at(a, i, late, deep + 1);
        match v {
            Value::Object(o) => Value::Object(o.iter().map(|(k, v)| (k.clone(), go(v))).filter(|(_, v)| !v.is_null()).collect::<Map<_, _>>()),
            Value::Array(l) => match l.first().and_then(|t| t.as_str()) {
                Some("Date") => l[1].clone(),
                Some("Set") => l[1..].iter().map(go).collect(),
                Some("Map") => Value::Object(l[1..].chunks(2).map(|p| (go(&p[0]).as_str().unwrap_or("").to_string(), go(&p[1]))).collect()),
                Some("Promise") => {
                    let id = &a[l[1].as_u64().unwrap_or(0) as usize];
                    late.iter().find(|c| c["type"] == "chunk" && (c["id"] == *id || c["id"] == l[1])).map_or(Value::Null, |c| devalue(&c["data"], late))
                }
                Some(_) => l.get(1).map_or(Value::Null, go),
                None => l.iter().map(go).collect(),
            },
            v => v.clone(),
        }
    }
    d.as_array().map_or(Value::Null, |a| at(a, &0.into(), late, 0))
}

/// a sveltekit form action: Ok(its answer) or Err(the reason)
pub fn action(url: String, body: Body, done: impl FnOnce(&mut App, Result<Value, String>) + Send + 'static) {
    send("POST", url, body, move |a, r| {
        let Some(r) = r else { return done(a, Err("no connection. try again.".into())) };
        let v = r.json();
        let d = v["data"].as_str().and_then(|s| serde_json::from_str::<Value>(s).ok()).map_or(Value::Null, |d| devalue(&d, &[]));
        match v["type"].as_str() {
            Some("redirect") => {
                let to = v["location"].as_str().unwrap_or("/").to_string();
                done(a, Ok(serde_json::json!({ "to": to })))
            }
            Some("success") => done(a, Ok(d)),
            _ => {
                let why = ["e", "error", "message"].iter().find_map(|k| d[*k].as_str()).or(v["error"]["message"].as_str()).unwrap_or("that did not work. try again.");
                done(a, Err(why.into()))
            }
        }
    });
}

// ---- the live socket ----

enum Out {
    Text(String),
    Close,
}
#[derive(Default)]
struct Live {
    tx: Option<(Sender<Out>, UnixStream)>, // the stream only rings a bell: "look at the list"
    keep: Vec<String>, // said again after every reconnect
}
static LIVE: Mutex<Live> = Mutex::new(Live { tx: None, keep: vec![] });
static ROUND: AtomicU32 = AtomicU32::new(0);

pub fn ws_open() {
    let mut l = LIVE.lock().unwrap();
    if l.tx.is_some() {
        return;
    }
    let (tx, rx) = channel();
    let Ok((ring, bell)) = UnixStream::pair() else { return };
    let _ = bell.set_nonblocking(true);
    l.tx = Some((tx, ring));
    let me = ROUND.fetch_add(1, Relaxed) + 1;
    spawn(move || {
        let mut tries = 0;
        while ROUND.load(Relaxed) == me {
            let t = Instant::now();
            if !ws_run(&rx, &bell) {
                break;
            }
            if t.elapsed() > Duration::from_secs(30) {
                tries = 0;
            }
            let ms = (500u64 << tries.min(12)).min(3_600_000);
            tries += 1;
            // a new word to send cuts the wait short, as a tap on a dead chat should
            match rx.recv_timeout(Duration::from_millis(ms / 2 + rnd() as u64 % (ms / 2 + 1))) {
                Ok(Out::Close) => break,
                Ok(Out::Text(_)) => tries = 0,
                Err(_) => {}
            }
        }
        let mut l = LIVE.lock().unwrap();
        if ROUND.load(Relaxed) == me {
            l.tx = None;
        }
    });
}
pub fn ws_close() {
    ROUND.fetch_add(1, Relaxed);
    if let Some((tx, mut ring)) = LIVE.lock().unwrap().tx.take() {
        let _ = tx.send(Out::Close);
        let _ = ring.write(&[1]);
    }
}
pub fn ws_send(v: Value, keep: bool) {
    let s = v.to_string();
    {
        let mut l = LIVE.lock().unwrap();
        if keep && !l.keep.contains(&s) {
            l.keep.push(s.clone());
        }
        if let Some((tx, ring)) = &mut l.tx {
            let _ = tx.send(Out::Text(s));
            let _ = ring.write(&[1]);
            return;
        }
    }
    ws_open();
}
pub fn ws_drop(v: Value) {
    let s = v.to_string();
    LIVE.lock().unwrap().keep.retain(|k| *k != s);
}
fn tell(v: Value) {
    post(Box::new(move |a: &mut App| a.heard(&v)) as Job);
}

trait Wire: Read + Write {}
impl<T: Read + Write> Wire for T {}

/// false when the server says this phone is signed out or locked
fn ws_run(rx: &Receiver<Out>, bell: &UnixStream) -> bool {
    use tungstenite::{Message, client::IntoClientRequest};
    let Some(r) = call("GET", "/api/wstoken", Body::None) else { return true };
    if matches!(r.code, 401 | 403 | 423) {
        return false;
    }
    let v = r.json();
    let (Some(url), Some(uid), Some(t)) = (v["ws"].as_str(), v["uid"].as_str(), v["t"].as_str()) else { return true };
    let Ok(mut req) = url.into_client_request() else { return true };
    let h = req.headers_mut();
    let Ok(p) = format!("x2.{uid}.{}.{t}", v["exp"]).parse() else { return true };
    h.insert("sec-websocket-protocol", p);
    h.insert("origin", ORIGIN.parse().unwrap());
    let Some(host) = req.uri().host().map(str::to_string) else { return true };
    let Ok(tcp) = TcpStream::connect((host.as_str(), req.uri().port_u16().unwrap_or(443))) else { return true };
    let _ = tcp.set_nodelay(true);
    let _ = tcp.set_read_timeout(Some(Duration::from_secs(12)));
    let Ok(raw) = tcp.try_clone() else { return true };
    let io: Box<dyn Wire> = if url.starts_with("ws:") { Box::new(tcp) } else {
        let roots = rustls::RootCertStore { roots: webpki_roots::TLS_SERVER_ROOTS.to_vec() };
        let Ok(name) = rustls::pki_types::ServerName::try_from(host) else { return true };
        let conf = rustls::ClientConfig::builder().with_root_certificates(roots).with_no_client_auth();
        let Ok(tls) = rustls::ClientConnection::new(Arc::new(conf), name) else { return true };
        Box::new(rustls::StreamOwned::new(tls, tcp))
    };
    let Ok((mut s, _)) = tungstenite::client(req, io) else { return true };

    for k in LIVE.lock().unwrap().keep.clone() {
        let _ = s.send(Message::text(k));
    }
    tell(serde_json::json!({ "type": "ws_up" }));
    // sleep until the server speaks, the screen has something to say, or a ping is due
    let _ = raw.set_nonblocking(true);
    let (mut heard, mut ping) = (Instant::now(), Instant::now());
    let mut open = true;
    while open {
        loop {
            match s.read() {
                Ok(Message::Text(m)) => {
                    heard = Instant::now();
                    if let Ok(v) = serde_json::from_str(m.as_str()) {
                        tell(v);
                    }
                }
                Ok(Message::Close(_)) => open = false,
                Ok(_) => heard = Instant::now(),
                Err(tungstenite::Error::Io(e)) if e.kind() == std::io::ErrorKind::WouldBlock => break,
                Err(_) => {
                    open = false;
                    break;
                }
            }
        }
        while let Ok(o) = rx.try_recv() {
            match o {
                Out::Text(m) => ws_put(&mut s, m, &mut open),
                Out::Close => {
                    let _ = s.close(None);
                    let _ = s.flush();
                    return false;
                }
            }
        }
        if ping.elapsed() >= Duration::from_secs(30) {
            ping = Instant::now();
            ws_put(&mut s, r#"{"type":"ping"}"#.into(), &mut open);
            open &= heard.elapsed() < Duration::from_secs(65);
        }
        if open {
            let want = |fd| libc::pollfd { fd, events: libc::POLLIN, revents: 0 };
            let mut p = [want(raw.as_raw_fd()), want(bell.as_raw_fd())];
            let left = Duration::from_secs(30).saturating_sub(ping.elapsed());
            unsafe { libc::poll(p.as_mut_ptr(), 2, left.as_millis() as i32 + 1) };
            let _ = (&*bell).read(&mut [0; 64]);
        }
    }
    tell(serde_json::json!({ "type": "ws_down" }));
    true
}

fn ws_put<S: Read + Write>(s: &mut tungstenite::WebSocket<S>, m: String, open: &mut bool) {
    match s.send(tungstenite::Message::text(m)) {
        Err(tungstenite::Error::Io(e)) if e.kind() == std::io::ErrorKind::WouldBlock => {}
        r => *open &= r.is_ok(),
    }
}

pub fn rnd() -> u32 {
    let mut b = [0u8; 4];
    let _ = ring::rand::SecureRandom::fill(&ring::rand::SystemRandom::new(), &mut b);
    u32::from_le_bytes(b)
}
pub fn uuid() -> String {
    let h = format!("{:08x}{:08x}{:08x}{:08x}", rnd(), rnd(), rnd(), rnd());
    format!("{}-{}-4{}-a{}-{}", &h[..8], &h[8..12], &h[13..16], &h[17..20], &h[20..32])
}

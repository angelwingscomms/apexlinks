//! The wires of a call. One thread owns one network socket and a direct connection to every person
//! in the call; when two phones cannot reach each other, a relay passes their packets on.
use crate::{call, java, locks, net, voice};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr, ToSocketAddrs, UdpSocket};
use std::sync::mpsc::{Receiver, Sender, channel};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use str0m::bwe::{Bitrate, BweKind};
use str0m::change::{SdpAnswer, SdpOffer, SdpPendingOffer};
use str0m::format::Codec;
use str0m::media::{Direction, Frequency, KeyframeRequestKind, MediaData, MediaKind, MediaTime, Mid};
use str0m::net::{Protocol, Receive, Transmit};
use str0m::{Candidate, Event, IceConnectionState, Input, Output, Rtc};

pub enum Do {
    Offer(String),
    Answer(String, String),
    Answered(String, String),
    Ice(String, String),
    Drop(String),
    Cam(bool),
    Shown(bool),
    Sound(Vec<u8>),
    /// one picture from the camera: bytes, microseconds, Android's flags
    Frame(Vec<u8>, u64, i32),
    /// asks the world what our address looks like from outside
    Stun(SocketAddr),
    Relay(SocketAddr, String, String),
    End,
}

static LINE: Mutex<Option<(Sender<Do>, UdpSocket, SocketAddr)>> = Mutex::new(None);

pub fn tell(d: Do) {
    if let Some((tx, bell, at)) = &*LINE.lock().unwrap() {
        let _ = tx.send(d);
        let _ = bell.send_to(&[], at); // the thread sleeps on its socket, so an empty packet wakes it
    }
}

/// `ctx` goes on every signal, so the other side knows which chat or room it belongs to
pub fn start(ctx: String, cam: bool) -> std::io::Result<()> {
    let sock = UdpSocket::bind((Ipv6Addr::UNSPECIFIED, 0)).or_else(|_| UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0)))?;
    let (tx, rx) = channel();
    let me = (Ipv4Addr::LOCALHOST, sock.local_addr()?.port()).into();
    *LINE.lock().unwrap() = Some((tx, UdpSocket::bind((Ipv4Addr::LOCALHOST, 0))?, me));
    net::spawn(|| {
        if let Some(a) = first(("stun.l.google.com", 19302)) {
            tell(Do::Stun(a));
        }
    });
    net::spawn(|| {
        let Some(r) = net::call("POST", "/api/turn", net::Body::None).filter(|r| r.ok()) else { return };
        let v = r.json();
        let v = &v["iceServers"];
        for s in v.as_array().cloned().unwrap_or_else(|| vec![v.clone()]) {
            let u = &s["urls"];
            for u in u.as_array().cloned().unwrap_or_else(|| vec![u.clone()]) {
                let Some((host, how)) = u.as_str().and_then(|u| u.strip_prefix("turn:")).map(|u| u.split_once('?').unwrap_or((u, ""))) else { continue };
                if how == "transport=tcp" {
                    continue;
                }
                let (h, p) = host.rsplit_once(':').and_then(|(h, p)| Some((h, p.parse().ok()?))).unwrap_or((host, 3478));
                if let Some(a) = first((h, p)) {
                    return tell(Do::Relay(a, word(&s, "username"), word(&s, "credential")));
                }
            }
        }
    });
    std::thread::Builder::new().name("call".into()).spawn(move || Engine::new(sock, ctx, cam).run(rx))?;
    Ok(())
}
pub fn stop() {
    tell(Do::End);
    *LINE.lock().unwrap() = None;
}

struct Peer {
    rtc: Rtc,
    pending: Option<SdpPendingOffer>,
    audio: Option<Mid>,
    video: Option<Mid>,
    /// their description arrived, so addresses can be used
    far: bool,
    early: Vec<String>,
    up: bool,
    lost: Option<Instant>,
    room: u64, // bits a second the way to them can carry
    low: bool,
    well: Option<Instant>,
    keyed: bool, // they have a whole picture to build the next ones on
    asked: Option<Instant>,
}

struct Engine {
    sock: UdpSocket,
    six: bool,
    ctx: String,
    peers: Vec<(String, Peer)>,
    here: Vec<Candidate>,
    home: Vec<SocketAddr>,
    asks: Vec<Ask>,
    relay: Option<Relay>,
    card: str0m::config::DtlsCert,
    cam: bool,
    shown: bool,
    eye: (&'static str, u64, bool), // what the camera was last told: codec, bits, half size
    head: Vec<u8>, // the encoder's own description of its pictures, sent before each whole one
    key: Option<Instant>,
    t0: Instant,
    said: u64, // sound samples sent so far
    tuned: Instant,
}

/// a question sent to a server, said again until answered
struct Ask {
    id: [u8; 12],
    to: SocketAddr,
    msg: Vec<u8>,
    due: Instant,
    left: u8,
    ip: Option<IpAddr>,
}
struct Relay {
    at: SocketAddr,
    user: String,
    pass: String,
    realm: Vec<u8>,
    nonce: Vec<u8>,
    mine: Option<SocketAddr>,
    ok: HashMap<IpAddr, Instant>,
    due: Instant,
}

const H264: &str = "video/avc";
const VP8: &str = "video/x-vnd.on2.vp8";

impl Engine {
    fn new(sock: UdpSocket, ctx: String, cam: bool) -> Engine {
        let six = sock.local_addr().is_ok_and(|a| a.is_ipv6());
        let port = sock.local_addr().map_or(0, |a| a.port());
        // the address this phone would use to reach the world, old kind and new kind
        let ip = |from: &str, to: &str| UdpSocket::bind(from).and_then(|s| s.connect(to).and_then(|_| s.local_addr())).ok().map(|a| SocketAddr::new(a.ip(), port));
        let mut home: Vec<SocketAddr> = ip("0.0.0.0:0", "8.8.8.8:53").into_iter().collect();
        if six {
            home.extend(ip("[::]:0", "[2001:4860:4860::8888]:53"));
        }
        let here = home.iter().filter_map(|a| Candidate::host(*a, "udp").ok()).collect();
        let now = Instant::now();
        Engine {
            sock, six, ctx, peers: vec![], here, home, asks: vec![], relay: None, card: locks::card(), cam, shown: true,
            eye: ("", 0, false), head: vec![], key: None, t0: now, said: 0, tuned: now - Duration::from_secs(9),
        }
    }

    fn run(mut self, rx: Receiver<Do>) {
        java::stay();
        let mut buf = vec![0; 2048];
        loop {
            while let Ok(d) = rx.try_recv() {
                if !self.take(d) {
                    java::up("eye", &[""], &[0, 0, 0]);
                    return;
                }
            }
            let now = Instant::now();
            let mut next = now + Duration::from_secs(1);
            for a in &mut self.asks {
                if a.due <= now {
                    (a.due, a.left) = (now + Duration::from_millis(500), a.left - 1);
                    put(&self.sock, self.six, a.to, &a.msg);
                }
                next = next.min(a.due);
            }
            self.asks.retain(|a| a.left > 0);
            if self.relay.as_ref().is_some_and(|r| r.due <= now) {
                self.renew(now);
            }
            if now >= self.tuned + Duration::from_secs(1) {
                self.tune(now);
            }
            let mut peers = std::mem::take(&mut self.peers);
            peers.retain_mut(|(who, p)| {
                if !p.rtc.is_alive() || p.rtc.handle_input(Input::Timeout(now)).is_err() || p.lost.is_some_and(|t| now >= t) {
                    call::lost(who);
                    return false;
                }
                loop {
                    match p.rtc.poll_output() {
                        Ok(Output::Timeout(t)) => {
                            next = next.min(t);
                            return true;
                        }
                        Ok(Output::Transmit(t)) => self.send(&t),
                        Ok(Output::Event(e)) => self.event(who, p, e, now),
                        Err(_) => {
                            call::lost(who);
                            return false;
                        }
                    }
                }
            });
            self.peers = peers;
            let _ = self.sock.set_read_timeout(Some(next.saturating_duration_since(Instant::now()).max(Duration::from_millis(1))));
            if let Ok((n, from)) = self.sock.recv_from(&mut buf) {
                let from = SocketAddr::new(from.ip().to_canonical(), from.port());
                self.hear(from, &buf[..n]);
            }
        }
    }

    // ---- what the app wants ----

    fn take(&mut self, d: Do) -> bool {
        match d {
            Do::Offer(who) => self.offer(&who),
            Do::Answer(who, sdp) => {
                let cam = self.cam;
                let i = self.peer(&who);
                let p = &mut self.peers[i].1;
                p.pending = None;
                let Ok(offer) = SdpOffer::from_sdp_string(&sdp) else { return true };
                let Ok(answer) = p.rtc.sdp_api().accept_offer(offer) else { return true };
                self.say(&who, json!({ "type": "answer", "sdp": { "type": "answer", "sdp": one_stream(answer.to_sdp_string()) } }));
                self.known(i);
                if cam {
                    self.add_video(&who);
                }
            }
            Do::Answered(who, sdp) => {
                let Some(i) = self.find(&who) else { return true };
                let p = &mut self.peers[i].1;
                if let (Some(pending), Ok(a)) = (p.pending.take(), SdpAnswer::from_sdp_string(&sdp)) {
                    let _ = p.rtc.sdp_api().accept_answer(pending, a);
                    self.known(i);
                }
            }
            Do::Ice(who, c) => {
                if let Some(i) = self.find(&who) {
                    self.peers[i].1.early.push(c);
                    if self.peers[i].1.far {
                        self.known(i);
                    }
                }
            }
            Do::Drop(who) => {
                self.peers.retain(|p| p.0 != who);
                self.tuned -= Duration::from_secs(9);
            }
            Do::Cam(on) => {
                self.cam = on;
                if on {
                    for who in self.peers.iter().map(|p| p.0.clone()).collect::<Vec<_>>() {
                        self.add_video(&who);
                    }
                }
                self.tune(Instant::now());
            }
            Do::Shown(on) => self.shown = on,
            Do::Sound(b) => {
                // after a silence the clock jumps ahead instead of playing catch-up
                let clock = self.t0.elapsed().as_millis() as u64 * 48;
                self.said = if clock > self.said + 4800 { clock } else { self.said + 960 };
                let (now, at, b) = (Instant::now(), MediaTime::new(self.said, Frequency::FORTY_EIGHT_KHZ), Arc::<[u8]>::from(b));
                for (_, p) in self.peers.iter_mut().filter(|p| p.1.up) {
                    let Some(w) = p.audio.and_then(|m| p.rtc.writer(m)) else { continue };
                    let Some(pt) = w.payload_params().find(|p| p.spec().codec == Codec::Opus).map(|p| p.pt()) else { continue };
                    let _ = w.write(pt, now, at, b.clone());
                }
            }
            Do::Frame(b, us, flags) => {
                if flags & 2 != 0 {
                    self.head = b;
                    return true;
                }
                let key = flags & 1 != 0;
                let codec = if self.eye.0 == H264 { Codec::H264 } else { Codec::Vp8 };
                let b: Arc<[u8]> = if key && codec == Codec::H264 && !self.head.is_empty() { [&self.head[..], &b].concat().into() } else { b.into() };
                let (now, at) = (Instant::now(), MediaTime::new(us * 9 / 100, Frequency::NINETY_KHZ));
                let mut want = false;
                for (_, p) in self.peers.iter_mut().filter(|p| p.1.up) {
                    let Some(w) = p.video.and_then(|m| p.rtc.writer(m)) else { continue };
                    p.keyed |= key;
                    want |= !p.keyed;
                    let Some(pt) = w.payload_params().find(|x| x.spec().codec == codec).map(|x| x.pt()).filter(|_| p.keyed) else { continue };
                    let _ = w.write(pt, now, at, b.clone());
                }
                if want {
                    self.whole();
                }
            }
            Do::Stun(a) => {
                let id = id();
                self.ask(id, a, stun(1, &id, &[], None), None);
            }
            Do::Relay(at, user, pass) => {
                self.relay = Some(Relay { at, user, pass, realm: vec![], nonce: vec![], mine: None, ok: HashMap::new(), due: Instant::now() });
            }
            Do::End => return false,
        }
        true
    }
    fn find(&self, who: &str) -> Option<usize> {
        self.peers.iter().position(|p| p.0 == who)
    }
    fn say(&self, who: &str, signal: Value) {
        net::ws_send(json!({ "type": "signal", "to": who, "signal": signal, "ctx": self.ctx }), false);
    }

    fn peer(&mut self, who: &str) -> usize {
        if let Some(i) = self.find(who) {
            return i;
        }
        let mut rtc = str0m::RtcConfig::new()
            .set_crypto_provider(Arc::new(locks::provider()))
            .set_dtls_cert(self.card.clone())
            .clear_codecs()
            .enable_opus(true, false)
            .enable_h264(true) // the phone's own chip packs and unpacks this one
            .enable_vp8(true)
            .enable_bwe(Some(Bitrate::kbps(400)))
            .set_reordering_size_audio(3)
            .build(Instant::now());
        for c in &self.here {
            rtc.add_local_candidate(c.clone());
        }
        rtc.bwe().set_bitrate(Bitrate::kbps(60), Bitrate::kbps(700));
        let p = Peer {
            rtc, pending: None, audio: None, video: None, far: false, early: vec![], up: false, lost: None, room: 400_000, low: false, well: None, keyed: false, asked: None,
        };
        self.peers.push((who.into(), p));
        self.peers.len() - 1
    }
    fn offer(&mut self, who: &str) {
        let cam = self.cam;
        let i = self.peer(who);
        let p = &mut self.peers[i].1;
        let old = p.video.map(|m| (m, p.rtc.media(m).map(|m| m.direction())));
        let mut api = p.rtc.sdp_api();
        if p.audio.is_none() {
            p.audio = Some(api.add_media(MediaKind::Audio, Direction::SendRecv, None, None, None));
        }
        match old {
            None if cam => p.video = Some(api.add_media(MediaKind::Video, Direction::SendRecv, None, None, None)),
            Some((m, Some(d))) if cam && !d.is_sending() => api.set_direction(m, Direction::SendRecv),
            _ => {}
        }
        if let Some((offer, pending)) = api.apply() {
            p.pending = Some(pending);
            self.say(who, json!({ "type": "offer", "sdp": { "type": "offer", "sdp": one_stream(offer.to_sdp_string()) } }));
        }
    }
    /// a call that began with voice only has no place for pictures yet, so the two sides agree again
    fn add_video(&mut self, who: &str) {
        let Some(i) = self.find(who) else { return };
        let p = &self.peers[i].1;
        let sends = p.video.and_then(|m| p.rtc.media(m)).is_some_and(|m| m.direction().is_sending());
        if !sends && p.pending.is_none() {
            self.offer(who);
        }
    }
    fn known(&mut self, i: usize) {
        let p = &mut self.peers[i].1;
        p.far = true;
        for c in p.early.drain(..) {
            if let Ok(c) = Candidate::from_sdp_string(&c) {
                p.rtc.add_remote_candidate(c);
            }
        }
    }
    /// a new way to reach us
    fn found(&mut self, c: Candidate) {
        if self.here.contains(&c) {
            return;
        }
        for (_, p) in &mut self.peers {
            p.rtc.add_local_candidate(c.clone());
        }
        for (who, _) in &self.peers {
            self.say(who, json!({ "type": "ice", "candidate": { "candidate": c.to_sdp_string(), "sdpMLineIndex": 0 } }));
        }
        self.here.push(c);
    }

    // ---- what the connections say ----

    fn event(&mut self, who: &str, p: &mut Peer, e: Event, now: Instant) {
        match e {
            Event::Connected => {
                p.up = true;
                self.tuned = now - Duration::from_secs(9);
            }
            Event::IceConnectionStateChange(s) => match s {
                // a hop between Wi-Fi and mobile data often heals by itself, so it gets ten seconds
                IceConnectionState::Disconnected => p.lost = Some(now + Duration::from_secs(10)),
                IceConnectionState::Connected | IceConnectionState::Completed => p.lost = None,
                IceConnectionState::Checking if !p.up => p.lost = Some(now + Duration::from_secs(30)),
                _ => {}
            },
            Event::MediaAdded(m) => {
                *(if m.kind == MediaKind::Audio { &mut p.audio } else { &mut p.video }) = Some(m.mid);
            }
            Event::MediaData(d) if d.params.spec().codec == Codec::Opus => voice::put(who, d.time.rebase(Frequency::FORTY_EIGHT_KHZ).numer(), d.data),
            Event::MediaData(d) if self.shown => watch(who, p, &d, now),
            Event::KeyframeRequest(_) => self.whole(),
            Event::EgressBitrateEstimate(BweKind::Twcc { estimate, .. }) => p.room = estimate.as_u64(),
            _ => {}
        }
    }
    /// asks our camera for a picture that stands on its own
    fn whole(&mut self) {
        if self.key.is_none_or(|t| t.elapsed() > Duration::from_millis(400)) {
            self.key = Some(Instant::now());
            java::up("eyeKey", &[], &[]);
        }
    }

    /// Picks what the camera sends, by the site's own rules (src/lib/call.ts). It packs each picture
    /// once and sends the same bytes to everyone, where a browser packs it again for each person.
    fn tune(&mut self, now: Instant) {
        self.tuned = now;
        let n = self.peers.iter().filter(|p| p.1.up).count() as u64;
        let (mut bits, mut half, mut all264) = (if n <= 1 { 400_000 } else { (400_000 / n).max(120_000) }, n >= 3, true);
        for (_, p) in self.peers.iter_mut().filter(|p| p.1.up) {
            match (p.low, p.room) {
                (false, ..250_000) => (p.low, p.well) = (true, None),
                (true, 500_001..) => {
                    let since = *p.well.get_or_insert(now);
                    p.low = now - since < Duration::from_secs(6);
                }
                (true, _) => p.well = None,
                _ => {}
            }
            if p.low {
                (bits, half) = (bits.min(150_000), true);
            }
            if let Some(w) = p.video.and_then(|m| p.rtc.writer(m)) {
                all264 &= w.payload_params().any(|x| x.spec().codec == Codec::H264);
            }
        }
        let codec = if !self.cam || n == 0 { "" } else if all264 { H264 } else { VP8 };
        if (codec, bits, half) != self.eye || !self.cam {
            if codec != self.eye.0 {
                self.head.clear();
                self.peers.iter_mut().for_each(|p| p.1.keyed = false);
            }
            self.eye = (codec, bits, half);
            java::up("eye", &[codec], &[self.cam as i32, bits as i32, half as i32]);
        }
    }

    // ---- packets ----

    fn send(&mut self, t: &Transmit) {
        let Some(r) = self.relay.as_ref().filter(|r| r.mine == Some(t.source)) else { return put(&self.sock, self.six, t.destination, &t.contents) };
        let (to, ip) = (t.destination, t.destination.ip());
        let old = r.ok.get(&ip).is_none_or(|t| *t <= Instant::now());
        let at = r.at;
        let i = id();
        let msg = stun(0x16, &i, &[(0x12, &mixed(to, &i)), (0x13, &t.contents)], None);
        if old && !self.asks.iter().any(|a| a.ip == Some(ip)) {
            self.allow(to);
        }
        put(&self.sock, self.six, at, &msg);
    }
    fn hear(&mut self, from: SocketAddr, b: &[u8]) {
        let server = self.asks.iter().any(|a| a.to == from) || self.relay.as_ref().is_some_and(|r| r.at == from);
        if server && b.len() >= 20 && b[4..8] == COOKIE {
            if u16::from_be_bytes([b[0], b[1]]) != 0x17 {
                return self.answer(from, b);
            }
            // the relay hands over a packet someone sent to us through it
            let id: [u8; 12] = b[8..20].try_into().unwrap();
            let (who, what) = (attr(b, 0x12).and_then(|v| unmix(v, &id)), attr(b, 0x13));
            if let (Some(who), Some(what), Some(mine)) = (who, what, self.relay.as_ref().and_then(|r| r.mine)) {
                self.deliver(who, mine, what);
            }
            return;
        }
        if let Some(mine) = self.home.iter().find(|a| a.is_ipv4() == from.is_ipv4()).copied() {
            self.deliver(from, mine, b);
        }
    }
    fn deliver(&mut self, source: SocketAddr, destination: SocketAddr, b: &[u8]) {
        let Ok(contents) = b.try_into() else { return };
        let i = Input::Receive(Instant::now(), Receive { proto: Protocol::Udp, source, destination, contents });
        if let Some((_, p)) = self.peers.iter_mut().find(|p| p.1.rtc.accepts(&i)) {
            if p.rtc.handle_input(i).is_err() {
                p.rtc.disconnect();
            }
        }
    }

    // ---- asking servers (RFC 8489, RFC 8656) ----

    fn ask(&mut self, id: [u8; 12], to: SocketAddr, msg: Vec<u8>, ip: Option<IpAddr>) {
        self.asks.push(Ask { id, to, msg, due: Instant::now(), left: 8, ip });
    }
    /// a question to the relay, signed once it has told us how
    fn relay_ask(&mut self, kind: u16, ip: Option<IpAddr>, more: impl Fn(&[u8; 12]) -> (u16, Vec<u8>)) {
        let Some(r) = &self.relay else { return };
        let id = id();
        let (k, v) = more(&id);
        let mut a = vec![(k, &v[..])];
        let mut key = None;
        if !r.realm.is_empty() {
            a.extend([(0x06, r.user.as_bytes()), (0x14, &r.realm[..]), (0x15, &r.nonce[..])]);
            use md5::Digest;
            key = Some(md5::Md5::digest([r.user.as_bytes(), b":", &r.realm, b":", r.pass.as_bytes()].concat()));
        }
        let (at, msg) = (r.at, stun(kind, &id, &a, key.as_ref().map(|k| &k[..])));
        self.ask(id, at, msg, ip);
    }
    fn renew(&mut self, now: Instant) {
        let Some(r) = &mut self.relay else { return };
        r.due = now + Duration::from_secs(240);
        // take a place on the relay (3), or keep the one we have (4)
        if r.mine.is_none() { self.relay_ask(3, None, |_| (0x19, vec![17, 0, 0, 0])) } else { self.relay_ask(4, None, |_| (0x0d, 600u32.to_be_bytes().into())) }
    }
    /// the relay only passes on packets from people we named
    fn allow(&mut self, to: SocketAddr) {
        self.relay_ask(8, Some(to.ip()), |id| (0x12, mixed(to, id)));
    }
    fn answer(&mut self, from: SocketAddr, b: &[u8]) {
        let id: [u8; 12] = b[8..20].try_into().unwrap();
        let Some(i) = self.asks.iter().position(|a| a.id == id && a.to == from) else { return };
        let ask = self.asks.swap_remove(i);
        let kind = u16::from_be_bytes([b[0], b[1]]);
        let seen = attr(b, 0x20).and_then(|v| unmix(v, &id));
        match (kind, &mut self.relay) {
            (0x101, _) => {
                let base = self.home.iter().find(|a| seen.is_some_and(|s| s.is_ipv4() == a.is_ipv4())).copied();
                if let Some(c) = base.zip(seen).and_then(|(base, seen)| Candidate::server_reflexive(seen, base, "udp").ok()) {
                    self.found(c);
                }
            }
            (0x103, Some(r)) => {
                r.mine = attr(b, 0x16).and_then(|v| unmix(v, &id));
                if let Some(c) = r.mine.and_then(|m| Candidate::relayed(m, m, "udp").ok()) {
                    self.found(c);
                }
            }
            (0x108, Some(r)) => {
                if let Some(ip) = ask.ip {
                    r.ok.insert(ip, Instant::now() + Duration::from_secs(240));
                }
            }
            // "who are you?" or "that pass is stale": sign with what it gave us and ask again, once
            (k, Some(r)) if k & 0x110 == 0x110 => {
                let code = attr(b, 0x09).filter(|v| v.len() > 3).map_or(0, |v| v[2] as u16 * 100 + v[3] as u16);
                let first = r.realm.is_empty();
                if let (Some(realm), Some(nonce), true) = (attr(b, 0x14), attr(b, 0x15), code == 438 || code == 401 && first) {
                    (r.realm, r.nonce, r.due) = (realm.into(), nonce.into(), Instant::now());
                }
            }
            _ => {}
        }
    }
}

/// hands a picture to the screen; after a gap the screen waits for one that stands on its own
fn watch(who: &str, p: &mut Peer, d: &MediaData, now: Instant) {
    let flags = d.is_keyframe() as i32 | (!d.contiguous as i32) << 1 | ((d.params.spec().codec == Codec::Vp8) as i32) << 2;
    let turn = d.ext_vals.video_orientation.map_or(0, |o| [0, 270, 180, 90][o as usize]);
    if java::frame(who, &d.data, d.time.as_micros(), flags, turn) && p.asked.is_none_or(|t| now - t > Duration::from_millis(500)) {
        p.asked = Some(now);
        if let Some(mut w) = p.rtc.writer(d.mid) {
            let _ = w.request_keyframe(None, KeyframeRequestKind::Pli);
        }
    }
}

/// voice and picture belong to one stream: the site shows the last stream it was given
fn one_stream(sdp: String) -> String {
    sdp.split_inclusive('\n').map(|l| match l.split_once("msid:") {
        Some((a, b)) if b.contains(' ') => format!("{a}msid:apexlinks {}", b.split_once(' ').unwrap().1),
        _ => l.into(),
    }).collect()
}

fn first(at: (&str, u16)) -> Option<SocketAddr> {
    at.to_socket_addrs().ok()?.find(SocketAddr::is_ipv4)
}
fn word(v: &Value, k: &str) -> String {
    v[k].as_str().unwrap_or("").into()
}

const COOKIE: [u8; 4] = [0x21, 0x12, 0xa4, 0x42];

fn put(s: &UdpSocket, six: bool, to: SocketAddr, b: &[u8]) {
    let ip = match to.ip() {
        IpAddr::V4(v) if six => v.to_ipv6_mapped().into(),
        ip => ip,
    };
    let _ = s.send_to(b, (ip, to.port()));
}
fn id() -> [u8; 12] {
    let mut b = [0; 12];
    b.chunks_exact_mut(4).for_each(|c| c.copy_from_slice(&net::rnd().to_le_bytes()));
    b
}
fn stun(kind: u16, id: &[u8; 12], attrs: &[(u16, &[u8])], key: Option<&[u8]>) -> Vec<u8> {
    let mut m = [&kind.to_be_bytes()[..], &[0, 0], &COOKIE, id].concat();
    let add = |m: &mut Vec<u8>, k: u16, v: &[u8]| {
        m.extend(k.to_be_bytes());
        m.extend((v.len() as u16).to_be_bytes());
        m.extend(v);
        m.resize(m.len().next_multiple_of(4), 0);
        let n = m.len() as u16 - 20;
        m[2..4].copy_from_slice(&n.to_be_bytes());
    };
    attrs.iter().for_each(|(k, v)| add(&mut m, *k, v));
    if let Some(key) = key {
        // the signature covers a length that already counts it
        add(&mut m, 8, &[0; 20]);
        let n = m.len() - 24;
        let s = locks::sign(key, &[&m[..n]]);
        m[n + 4..].copy_from_slice(&s);
    }
    m
}
fn attr(m: &[u8], want: u16) -> Option<&[u8]> {
    let mut b = &m[20..];
    while b.len() >= 4 {
        let (k, n) = (u16::from_be_bytes([b[0], b[1]]), u16::from_be_bytes([b[2], b[3]]) as usize);
        if k == want {
            return b.get(4..4 + n);
        }
        b = b.get(4 + n.next_multiple_of(4)..)?;
    }
    None
}
/// addresses travel mixed with the message's own number, so that no router "helpfully" rewrites them
fn mix(b: &mut [u8], id: &[u8; 12]) {
    b.iter_mut().zip(COOKIE.iter().chain(id)).for_each(|(a, b)| *a ^= b);
}
fn mixed(a: SocketAddr, id: &[u8; 12]) -> Vec<u8> {
    let mut ip = match a.ip() {
        IpAddr::V4(v) => v.octets().to_vec(),
        IpAddr::V6(v) => v.octets().to_vec(),
    };
    mix(&mut ip, id);
    [&[0, if a.is_ipv4() { 1 } else { 2 }][..], &(a.port() ^ 0x2112).to_be_bytes(), &ip].concat()
}
fn unmix(v: &[u8], id: &[u8; 12]) -> Option<SocketAddr> {
    let mut ip = v.get(4..)?.to_vec();
    mix(&mut ip, id);
    let ip: IpAddr = if ip.len() == 4 { <[u8; 4]>::try_from(ip).unwrap().into() } else { <[u8; 16]>::try_from(ip).ok()?.into() };
    Some((ip, u16::from_be_bytes([v[2], v[3]]) ^ 0x2112).into())
}

#[cfg(test)]
mod test {
    use super::*;

    /// RFC 5769 2.4: a request signed with a long-term password
    #[test]
    fn signed_question() {
        let id = *b"\x78\xad\x34\x33\xc6\xad\x72\xc0\x29\xda\x41\x2e";
        let user = "\u{30DE}\u{30C8}\u{30EA}\u{30C3}\u{30AF}\u{30B9}";
        use md5::Digest;
        let key = md5::Md5::digest(format!("{user}:example.org:TheMatrIX"));
        let m = stun(1, &id, &[(6, user.as_bytes()), (0x15, b"f//499k954d6OL34oL9FSTvy64sA"), (0x14, b"example.org")], Some(&key));
        assert_eq!(attr(&m, 8).unwrap(), b"\xf6\x70\x24\x65\x6d\xd6\x4a\x3e\x02\xb8\xe0\x71\x2e\x85\xc9\xa2\x8c\xa8\x96\x66");
    }
    /// RFC 5769 2.2 and 2.3
    #[test]
    fn mixed_addresses() {
        let id = *b"\xb7\xe7\xa7\x01\xbc\x34\xd6\x86\xfa\x87\xdf\xae";
        let four = b"\x00\x01\xa1\x47\xe1\x12\xa6\x43";
        assert_eq!(unmix(four, &id), Some("192.0.2.1:32853".parse().unwrap()));
        assert_eq!(mixed("192.0.2.1:32853".parse().unwrap(), &id), four);
        let six = b"\x00\x02\xa1\x47\x01\x13\xa9\xfa\xa5\xd3\xf1\x79\xbc\x25\xf4\xb5\xbe\xd2\xb9\xd9";
        assert_eq!(unmix(six, &id), Some("[2001:db8:1234:5678:11:2233:4455:6677]:32853".parse().unwrap()));
    }
}

//! Posting a listing, or changing one: src/routes/new
use super::parts::plain_select;
use super::*;
use crate::app::on;

#[derive(Default)]
pub struct New {
    d: Value,
    ready: bool,
    k: String,
    n: String,
    about: String,
    price: String,
    cu: String,
    place: String,
    spot: Value,
    remote: bool,
    wa: String,
    photos: Vec<Tile>,
    kept: Vec<String>, // photos the saved listing already has
    next: u32,
    finding: bool,
    denied: bool,
    busy: bool,
    err: String,
}
/// a saved photo, or one still shrinking and uploading
struct Tile {
    id: String,
    src: String,
    err: String,
}
const MOST: usize = 6;

impl New {
    pub fn new(path: &str) -> New {
        New { k: if net::param(path, "k") == "p" { "p" } else { "s" }.into(), ..Default::default() }
    }
    fn drop_photo(id: &str) {
        net::send("DELETE", format!("/api/photo?id={}", net::enc(id)), net::Body::None, |_, _| {});
    }
    fn unpick(&mut self, i: usize) {
        let x = self.photos.remove(i);
        java::up("unblob", &[&x.src], &[]);
        // a photo the saved listing still has is deleted on save, not before
        if !x.id.is_empty() && !self.kept.contains(&x.id) {
            Self::drop_photo(&x.id);
        }
    }
    fn find(&mut self, a: &mut App) {
        self.finding = true;
        let uid = a.uid();
        locate(move |a, at| {
            let Some(at) = at else { return a.with::<New>(Some(uid), |p, _| (p.finding, p.denied) = (false, true)) };
            name_place(at, move |a, v| {
                let pl = ["locality", "city", "principalSubdivision"].iter().map(|k| s(&v, k)).find(|x| !x.is_empty()).unwrap_or("").to_string();
                remember(at, &pl);
                a.with::<New>(Some(uid), |p, _| {
                    (p.finding, p.denied) = (false, false);
                    p.spot = json!({ "lat": at.0, "lon": at.1, "pl": pl });
                    if !pl.is_empty() {
                        p.place = pl;
                    }
                });
            });
        });
    }
    fn save(&mut self, a: &mut App) {
        // the browser would stop on an empty box and say so
        for (v, k, why) in [(&self.n, "n", "give your listing a title."), (&self.about, "a", "add a short description.")] {
            if v.trim().is_empty() {
                java::toast(why);
                return java::focus(k, -1);
            }
        }
        (self.busy, self.err) = (true, String::new());
        let ph: Vec<&str> = self.photos.iter().map(|p| &*p.id).filter(|i| !i.is_empty()).collect();
        let mut f = vec![
            ("i", s(&self.d["l"], "i").to_string()), ("ph", ph.join(",")), ("k", self.k.clone()), ("n", self.n.clone()), ("a", self.about.clone()),
            ("cu", self.cu.clone()), ("pa", self.price.clone()), ("pl", self.place.clone()), ("wa", self.wa.clone()),
        ];
        if self.spot.is_object() {
            f.extend([("lat", self.spot["lat"].to_string()), ("lon", self.spot["lon"].to_string())]);
        }
        if self.remote {
            f.push(("r", "on".into()));
        }
        let uid = a.uid();
        net::action("/new?/save".into(), net::Body::Form(f), move |a, r| match r {
            Ok(v) => {
                net::forget_pages();
                a.replace(s(&v, "to"));
            }
            Err(e) => a.with::<New>(Some(uid), |p, _| (p.busy, p.err) = (false, e)),
        });
    }
}

impl Page for New {
    fn data(&mut self, _: &mut App, d: Value) {
        if !std::mem::replace(&mut self.ready, true) {
            let l = &d["l"];
            let here = &d["here"];
            if l.is_object() {
                (self.k, self.n, self.about, self.remote) = (s(l, "k").into(), s(l, "n").into(), s(l, "a").into(), l["r"] == true);
                self.price = l["pa"].as_f64().map_or(String::new(), |v| v.to_string());
                self.kept = l["ph"].as_array().into_iter().flatten().filter_map(|x| Some(x.as_str()?.to_string())).collect();
                self.photos = self.kept.iter().map(|id| Tile { id: id.clone(), src: photo(id, true), err: String::new() }).collect();
            }
            self.spot = if l["g"].is_object() { l["g"].clone() } else { here.clone() };
            self.place = l["pl"].as_str().or(here["pl"].as_str()).unwrap_or("").into();
            self.cu = l["cu"].as_str().or(d["cu"].as_str()).unwrap_or("USD").into();
            self.wa = if s(&d, "wa").is_empty() { String::new() } else { format!("+{}", s(&d, "wa")) };
        }
        self.d = d;
    }
    fn typed(&mut self, _: &mut App, k: &str, v: &str) {
        *match k {
            "n" => &mut self.n,
            "a" => &mut self.about,
            "pa" => &mut self.price,
            "pl" => &mut self.place,
            _ => &mut self.wa,
        } = v.into();
    }
    fn enter(&mut self, a: &mut App, _: &str) {
        if !self.busy {
            self.save(a);
        }
    }
    fn picked(&mut self, a: &mut App, _: &str, _: String, _: String, b: Vec<u8>) {
        if self.photos.len() >= MOST {
            return;
        }
        self.next += 1;
        let src = format!("blob:new{}", self.next);
        java::bytes_up("blob", &src, &b);
        self.photos.push(Tile { id: String::new(), src: src.clone(), err: String::new() });
        let uid = a.uid();
        net::spawn(move || {
            // a 12 MB phone photo leaves as about 250 KB, with a small copy for the cards
            let r = java::shrink(&b, 1600, 82).zip(java::shrink(&b, 640, 72)).ok_or("could not read that photo".to_string()).and_then(|(f, t)| {
                let f = net::Body::Files(vec![("f", "f.webp".into(), "image/webp".into(), f), ("t", "t.webp".into(), "image/webp".into(), t)]);
                let r = net::call("POST", "/api/photo", f).ok_or("no connection".to_string())?;
                if r.ok() { Ok(s(&r.json(), "id").to_string()) } else { Err(r.why("upload failed")) }
            });
            crate::app::post(Box::new(move |a| {
                let mut home = false;
                let id = r.as_ref().ok().cloned();
                a.with::<New>(Some(uid), |p, _| if let Some(x) = p.photos.iter_mut().find(|x| x.src == src) {
                    home = true;
                    match r {
                        Ok(id) => x.id = id,
                        Err(e) => x.err = e,
                    }
                });
                // taken off the page while it was still going up
                if let (false, Some(id)) = (home, id) {
                    New::drop_photo(&id);
                }
            }));
        });
    }

    fn view(&self, _: &App) -> Node {
        let edit = self.d["l"].is_object();
        let svc = self.k == "s";
        let up = self.photos.iter().any(|p| p.id.is_empty() && p.err.is_empty());
        let count = |v: &str| v.encode_utf16().count();
        let name = |x: &'static str, more: &'static str| rich("text-sm text-ink-soft", [run("", x), run("text-mute", more)]);
        const BOX: &str = "field min-h-11 text-base";
        let mut out = vec![div("space-y-2", [t("eyebrow", if edit { "edit listing" } else { "new listing" }), t("h1", if edit { "edit your listing" } else { "what are you listing?" })])];
        let asks: Vec<&str> = self.d["asks"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
        if !asks.is_empty() {
            let pl = s(&self.d["here"], "pl");
            out.push(div("card space-y-3 p-4", [
                t("text-sm text-ink-soft", format!("people {} are looking for:", if pl.is_empty() { "nearby".into() } else { format!("around {pl}") })),
                div("flex flex-wrap gap-2", asks.iter().map(|x| {
                    let v = x.to_string();
                    div("flex min-h-[36px] items-center px-[14px] rounded-full text-[13px] border border-line-2 text-ink", [t("", v.clone())]).tap(on(move |p: &mut New, _| p.n = v.clone()))
                }).collect::<Vec<_>>()),
                t("text-[12px] text-mute", "tap one to fill your title — we’ll let them know once you post."),
            ]));
        }
        const TILE: &str = "relative aspect-square overflow-hidden rounded-[14px] bg-panel border border-line";
        let mut tiles: Vec<Node> = self.photos.iter().enumerate().map(|(i, p)| {
            let veil = |n| div("absolute inset-0 flex items-center justify-center p-2 text-center bg-black/35 text-white", [n]);
            div(TILE, [
                img(if p.err.is_empty() { "h-full w-full object-cover" } else { "h-full w-full object-cover opacity-30" }, p.src.clone()),
                if i == 0 { t("absolute left-[6px] bottom-[6px] px-2 py-[2px] rounded-full text-[11px] bg-black/60 text-white", "cover") } else { none() },
                if !p.err.is_empty() { veil(t("text-[12px]", p.err.clone())) } else if p.id.is_empty() { veil(icon("loader-circle", 20.0, "spin")) } else { none() },
                div("absolute top-[6px] right-[6px] flex items-center justify-center h-[32px] w-[32px] max-sm:h-[40px] max-sm:w-[40px] rounded-full bg-black/60 text-white", [icon("x", 14.0, "")]).label("remove photo").tap(on(move |p: &mut New, _| p.unpick(i))),
            ]).label(if i == 0 { "cover photo" } else { "make this the cover" }).tap(on(move |p: &mut New, _| p.photos[..=i].rotate_right(1)))
        }).collect();
        if self.photos.len() < MOST {
            tiles.push(div(format!("{TILE} flex flex-col items-center justify-center gap-[6px] text-ink-soft border-dashed border-line-2"), [icon("image-plus", 22.0, ""), t("text-[12px]", if self.photos.is_empty() { "add photos" } else { "add more" })])
                .tap(|_| java::pick("photo", "image/*", true)));
        }
        let kind = |k: &'static str, label: &'static str| div(if self.k == k { "flex items-center justify-center min-h-[40px] rounded-full text-[14px] bg-panel-solid text-ink shadow-xs" } else { "flex items-center justify-center min-h-[40px] rounded-full text-[14px] text-ink-soft" }, [t("", label)]).tap(on(move |p: &mut New, _| p.k = k.into()));
        let known = self.spot.is_object();
        let rough = self.spot["ip"] == true;
        let mut form = vec![
            div("space-y-2", [name("photos ", "(a couple of clear photos help a lot)"), div("grid grid-cols-3 gap-2", tiles)]),
            div("grid grid-cols-2 p-1 rounded-full bg-panel border border-line", [kind("s", "a service"), kind("p", "a product")]),
            div("space-y-2", [
                div("flex items-baseline justify-between", [t("text-sm text-ink-soft", "title"), t("text-[11px] tabular-nums text-mute", format!("{}/80", count(&self.n)))]),
                field(BOX, Field { key: "n".into(), value: self.n.clone(), hint: if svc { "e.g. phone screen repair" } else { "e.g. handmade leather sandals" }.into(), max: 80, ..Default::default() }),
            ]),
            div("space-y-2", [
                div("flex items-baseline justify-between", [t("text-sm text-ink-soft", "description"), t("text-[11px] tabular-nums text-mute", format!("{}/2000", count(&self.about)))]),
                field("field text-base leading-relaxed", Field { key: "a".into(), value: self.about.clone(), hint: "tell people what it is, what’s included, and how it works".into(), max: 2000, lines: true, rows: 5, ..Default::default() }),
            ]),
            div("space-y-2", [
                name("price ", "(optional)"),
                div("flex gap-2", [
                    plain_select("min-h-11 w-24 shrink-0", "currency", self.cu.clone()).tap(on(|p: &mut New, _| {
                        choose(java::text_of("currencies", &[], &[]), &p.cu, |a, v| {
                            let v = v.to_string();
                            a.with::<New>(None, |p, _| p.cu = v);
                        });
                    })),
                    field("field min-h-11 min-w-0 flex-1 text-base tabular-nums", Field { key: "pa".into(), value: self.price.clone(), hint: "optional".into(), kind: 7, ..Default::default() }),
                ]),
            ]),
            div("space-y-2", [
                t("text-sm text-ink-soft", "where"),
                div("card flex flex-wrap items-center justify-between gap-3 p-4", [
                    div("inline-flex items-center gap-2 text-base", [
                        icon("map-pin", 16.0, "text-accent"),
                        t("", if !self.place.is_empty() { self.place.clone() } else if known { "location set".into() } else { "not set".into() }),
                        if rough && self.place == s(&self.spot, "pl") { t("text-[12px] text-mute", "approximate") } else { none() },
                    ]),
                    div("btn min-h-10 disabled:opacity-50", [if self.finding { icon("loader-circle", 14.0, "spin") } else { none() }, t("", if known && !rough { "update" } else { "use my exact location" })]).tap(on(|p: &mut New, a| p.find(a))).off(self.finding),
                ]),
                field(BOX, Field { key: "pl".into(), value: self.place.clone(), hint: "city or area (optional)".into(), max: 80, ..Default::default() }),
                t("text-[12px] text-mute", if self.denied { "location is off — type your city above, or turn on remote below." } else { "people only see your general area and distance, never your exact address." }),
            ]),
            div("card flex items-center justify-between gap-4 p-4", [
                div("space-y-0.5", [
                    div("flex items-center gap-2 text-base", [icon("globe", 16.0, "text-accent"), t("", if svc { "i can do this remotely" } else { "i can ship it or deliver online" })]),
                    t("text-[12px] text-mute", "people anywhere can find it, not just nearby"),
                ]),
                div(if self.remote { "relative shrink-0 w-[44px] h-[26px] rounded-full bg-accent" } else { "relative shrink-0 w-[44px] h-[26px] rounded-full bg-line-2" }, [
                    div(if self.remote { "absolute top-[3px] left-[21px] w-[20px] h-[20px] rounded-full bg-white" } else { "absolute top-[3px] left-[3px] w-[20px] h-[20px] rounded-full bg-white" }, []),
                ]),
            ]).tap(on(|p: &mut New, _| p.remote = !p.remote)),
            div("space-y-2", [
                name("whatsapp ", "(optional)"),
                div("relative", [
                    field("field min-h-11 pl-10 text-base tabular-nums", Field { key: "wa".into(), value: self.wa.clone(), hint: format!("+{} …", if s(&self.d, "dial").is_empty() { "1" } else { s(&self.d, "dial") }).into(), kind: 5, ..Default::default() }),
                    icon("message-circle", 16.0, "absolute top-1/2 left-3.5 -translate-y-1/2 text-mute"),
                ]),
                t("text-[12px] text-mute", "lets people reach you on whatsapp in one tap."),
            ]),
        ];
        if !self.err.is_empty() {
            form.push(t("text-sm text-danger", self.err.clone()));
        }
        form.push(t("btn btn-amber min-h-12 w-full text-base disabled:opacity-50", if self.busy { "saving…" } else if up { "adding photos…" } else if edit { "save changes" } else { "post listing" }).tap(on(|p: &mut New, a| p.save(a))).off(self.busy || up));
        out.push(div("space-y-6", form));
        div("mx-auto max-w-xl space-y-7 py-4", out)
    }
}

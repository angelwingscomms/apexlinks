//! Finding, filtering and starting rooms: src/routes/rooms/+page.svelte
use super::*;
use super::parts::*;
use crate::app::{modal, on};

#[derive(Default)]
pub struct Rooms {
    me: String,
    mine: Vec<Value>,
    found: Vec<Value>,
    f: Folders,
    q: String,
    busy: bool,
    searched: bool,
    created: bool,
    p: Place,
    filters: bool,
    form: bool,
    name: String,
    about: String,
    tag: String,
    tags: Vec<String>,
    making: bool,
    err: bool,
}
impl HasFolders for Rooms {
    fn folders(&mut self) -> &mut Folders {
        &mut self.f
    }
}
impl HasPlace for Rooms {
    fn place(&mut self) -> &mut Place {
        &mut self.p
    }
}
pub fn members(g: &Value) -> usize {
    g["members"].as_array().map_or(0, Vec::len)
}
pub fn count(g: &Value) -> String {
    let n = members(g);
    format!("{n} member{}", if n == 1 { "" } else { "s" })
}
impl Rooms {
    fn search(&mut self, a: &mut App) {
        (self.busy, self.searched) = (true, true);
        let q: Vec<String> = [("q", self.q.trim()), ("country", &self.p.country), ("state", &self.p.region), ("city", &self.p.city)].iter().filter(|x| !x.1.is_empty()).map(|(k, v)| format!("{k}={}", net::enc(v))).collect();
        a.api::<Rooms>("GET", format!("/api/groups?{}", q.join("&")), Value::Null, |p, _, r| {
            p.busy = false;
            p.found = r.json()["r"].as_array().cloned().unwrap_or_default();
        });
    }
    fn create(&mut self, a: &mut App) {
        self.err = false;
        if self.name.trim().is_empty() || self.making {
            return;
        }
        self.making = true;
        let mut b = json!({ "name": self.name, "description": self.about, "tags": self.tags });
        for (k, v) in [("country", &self.p.country), ("state", &self.p.region), ("city", &self.p.city)] {
            if !v.is_empty() {
                b[k] = v.clone().into();
            }
        }
        a.api::<Rooms>("POST", "/api/groups", b, |p, a, r| {
            p.making = false;
            if !r.ok() {
                p.err = true;
                return;
            }
            p.form = false;
            let to = format!("/~{}", s(&r.json()["g"], "id"));
            a.after(0, move |a| a.go(&to));
        });
    }
}
impl Page for Rooms {
    fn data(&mut self, a: &mut App, d: Value) {
        let list = |k: &str| d[k].as_array().cloned().unwrap_or_default();
        self.me = a.me().into();
        self.mine = list("mine");
        if !self.searched {
            self.found = list("rooms");
        }
        self.f = Folders { all: list("folders"), kind: "r", at: std::mem::take(&mut self.f.at), ..Default::default() };
    }
    fn typed(&mut self, _: &mut App, k: &str, v: &str) {
        *match k {
            "q" => &mut self.q,
            "city" => &mut self.p.city,
            "name" => &mut self.name,
            "about" => &mut self.about,
            "tag" => &mut self.tag,
            _ => &mut self.f.name,
        } = v.into();
    }
    fn enter(&mut self, a: &mut App, k: &str) {
        match k {
            "q" => self.search(a),
            "folder" => folder_enter(self, a),
            "tag" => add_tag(&mut self.tags, &mut self.tag),
            "name" => self.create(a),
            _ => {}
        }
    }
    fn back(&mut self, _: &mut App) -> bool {
        std::mem::take(&mut self.filters) || std::mem::take(&mut self.form) || std::mem::take(&mut self.f.edit)
    }
    fn over(&self, a: &App) -> Vec<Node> {
        if self.filters {
            return modal("location", false, on(|p: &mut Rooms, _| p.filters = false), vec![
                div("flex flex-col gap-4", [places::<Rooms>(a, &self.p, "any country")]),
                div("mt-6 flex items-center gap-3 border-t border-line pt-5", [
                    t("btn", "clear").tap(on(|p: &mut Rooms, _| p.p = Place::default())),
                    t("btn btn-amber ml-auto", "apply").tap(on(|p: &mut Rooms, a| {
                        p.filters = false;
                        p.search(a);
                    })),
                ]),
            ]);
        }
        if self.form {
            return modal("start a room", false, on(|p: &mut Rooms, _| p.form = false), vec![div("flex flex-col gap-3", [
                field("field", Field { key: "name".into(), value: self.name.clone(), hint: "room name".into(), max: 60, ..Default::default() }),
                field("field", Field { key: "about".into(), value: self.about.clone(), hint: "what’s this room about? people will find it using this.".into(), lines: true, rows: 3, ..Default::default() }),
                tag_box(&self.tags, "tag", &self.tag, false, |a, i| a.with::<Rooms>(None, |p, _| { p.tags.remove(i); })),
                places::<Rooms>(a, &self.p, "no country"),
                div("btn btn-amber self-start disabled:opacity-50", [icon("plus", 15.0, ""), t("", if self.making { "creating" } else { "create room" })]).tap(on(|p: &mut Rooms, a| p.create(a))).off(self.making),
                if self.err { t("text-[13px] text-red-400", "could not create that group") } else { none() },
            ])]);
        }
        folder_box::<Rooms>(&self.f, &self.mine.iter().map(|g| (s(g, "id").to_string(), s(g, "name").to_string())).collect::<Vec<_>>(), "rooms")
    }
    fn view(&self, a: &App) -> Node {
        let n = [&self.p.country, &self.p.region, &self.p.city].iter().filter(|x| !x.is_empty()).count();
        let found: Vec<Node> = self.found.iter().map(|g| {
            let id = s(g, "id").to_string();
            let joined = self.mine.iter().any(|m| s(m, "id") == id);
            let spot = Place::line(g);
            div("card", [
                div("flex flex-wrap items-center justify-between gap-x-2", [
                    div("inline-flex min-h-11 min-w-0 items-center text-[16px] font-medium tracking-[-0.01em]", [t("min-w-0", s(g, "name").to_string())]).go(format!("/~{id}")),
                    if spot.is_empty() { none() } else { t("text-[12px] tracking-[0.04em] text-mute", spot) },
                    match g["score"].as_f64() {
                        Some(v) => rich("text-[13px] text-accent", [run("", format!("{:.0}", v * 100.0)), run("text-[10px] opacity-70", "%")]),
                        None => none(),
                    },
                ]),
                div("mt-1 flex items-center gap-3", [
                    div("flex items-center gap-1 text-[12px] text-mute", [icon("users", 13.0, ""), t("", count(g))]),
                    t("btn ml-auto", if joined { "open" } else { "join" }).tap(move |a| {
                        let id = id.clone();
                        if joined {
                            return a.go(&format!("/~{id}"));
                        }
                        a.api::<Rooms>("POST", format!("/api/groups/{id}"), json!({ "action": "join" }), move |p, a, r| {
                            if r.ok() {
                                p.mine.retain(|m| s(m, "id") != id);
                                p.mine.insert(0, r.json()["g"].clone());
                                a.after(0, move |a| a.go(&format!("/~{id}")));
                            }
                        });
                    }),
                ]),
            ])
        }).collect();
        let mine: Vec<Node> = self.mine.iter().filter(|g| self.f.holds(s(g, "id")) && (!self.created || s(g, "owner") == self.me)).map(|g| {
            let spot = Place::line(g);
            div("card person", [
                t("text-[15px] font-medium tracking-[-0.01em]", s(g, "name").to_string()),
                if spot.is_empty() { none() } else { t("text-[11.5px] tracking-[0.04em] text-mute", spot) },
            ]).go(format!("/~{}", s(g, "id")))
        }).collect();
        let know = a.signed_in();
        div("", [
            div("mb-8", [
                t("eyebrow", "your rooms"),
                rich("display mt-2 mb-5 text-[clamp(24px,4vw,34px)] leading-[0.98] whitespace-pre-line", [run("", "find a "), run("text-accent", "room"), run("", "\nor start one.")]),
                div("flex gap-2 sm:gap-3", [
                    div("relative min-w-0 flex-1", [
                        field("field w-full py-2.5 pr-3 pl-9", Field { key: "q".into(), value: self.q.clone(), hint: "search rooms by what they're about…".into(), kind: 4, ..Default::default() }),
                        icon("search", 15.0, "absolute top-1/2 left-3 -translate-y-1/2 text-faint"),
                    ]),
                    div("btn btn-amber disabled:opacity-50", [icon("search", 15.0, "")]).label("search rooms").tap(on(|p: &mut Rooms, a| p.search(a))).off(self.busy),
                    div("btn btn-icon relative", [
                        icon("sliders-horizontal", 16.0, ""),
                        if n > 0 { div("absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-ink", [t("", n.to_string())]) } else { none() },
                    ]).label("room filters").tap(on(|p: &mut Rooms, _| p.filters = true)),
                ]),
                if !found.is_empty() { div("mt-4 grid grid-cols-1 gap-2.5", found) }
                else if self.busy { none() }
                else { t("mt-6 text-[13px] text-faint", if !self.q.is_empty() || n > 0 { "no rooms matched — want to start one?" } else { "no public rooms yet — want to start the first one?" }) },
            ]),
            div("mb-8", [div("btn btn-amber", [icon("plus", 15.0, ""), t("", "start a room")]).tap(move |a| if know { a.with::<Rooms>(None, |p, _| p.form = true) } else { a.go("/login?next=/rooms") })]),
            div("", [
                t("eyebrow mb-1", "yours"),
                check(self.created, "rooms you created", "min-h-11 w-fit text-[12px] text-mute").tap(on(|p: &mut Rooms, _| p.created = !p.created)),
                div("mt-3", [folder_bar::<Rooms>(&self.f)]),
                if mine.is_empty() { t("mt-4 text-[13px] text-faint", "you haven’t joined any rooms yet. search above or start one.") } else { div("mt-5 grid grid-cols-1 gap-2.5", mine) },
            ]),
        ])
    }
}
pub fn add_tag(tags: &mut Vec<String>, typed: &mut String) {
    let x = std::mem::take(typed).trim().to_string();
    if !x.is_empty() && !tags.contains(&x) {
        tags.push(x);
    }
}

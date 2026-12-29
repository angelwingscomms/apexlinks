//! The front page: src/routes/+page.svelte
use super::*;
use crate::app::on;
use std::collections::{HashMap, HashSet};

pub struct Home {
    q: String,
    found: Value,
    shown_q: String,
    loading: bool,
    failed: bool,
    near: Near,
    cache: HashMap<String, Value>,
    wait: u32,
    asking: bool,
    wanted: String,
    err: String,
    open: HashSet<usize>,
    want: bool,
}
fn norm(q: &str) -> String {
    q.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase()
}
fn plural(n: usize, one: &str, many: &str) -> String {
    format!("{n} {}", if n == 1 { one } else { many })
}
const FAQ: [(&str, &str); 6] = [
    ("what is apexlinks?", "a free place to find local services, handmade goods and people who can help, then message them directly. you can also list what you sell or offer."),
    ("is it free?", "browsing and listing are free, and apexlinks takes no cut of a sale. price, payment and delivery are agreed between you and the other person."),
    ("do i need an account?", "no to look around: products, services, people and rooms are readable signed out. an account is needed to list something or send a message."),
    ("how do i find something near me?", "type what you need in plain words and set your area with the near bar. listings that are close, remote or shipping to you are ranked together."),
    ("how do i sell or offer something?", "post it from the list button in a minute: a title, a description, photos, an optional price and the area you work in. you get your own link to share."),
    ("is it safe?", "it is for adults 18 and over. listings are not verified, so meet in public if you meet at all, never pay in advance to a stranger, and report anyone who pressures you with the feedback button."),
];

impl Home {
    pub fn new(path: &str) -> Home {
        Home {
            q: net::param(path, "q"), found: Value::Null, shown_q: String::new(), loading: false, failed: false, near: Near::default(),
            cache: HashMap::new(), wait: 0, asking: false, wanted: String::new(), err: String::new(), open: HashSet::new(),
            want: net::param(path, "w") == "1",
        }
    }
    fn run(&mut self, a: &mut App) {
        a.cancel(self.wait);
        let key = norm(&self.q);
        if let Some(d) = self.cache.get(&key).cloned() {
            return self.show(a, key, d);
        }
        (self.loading, self.failed) = (true, false);
        a.api::<Home>("GET", format!("/api/discover?q={}", net::enc(&key)), Value::Null, move |p, a, r| {
            if norm(&p.q) != key {
                return;
            }
            if !r.ok() {
                (p.loading, p.failed) = (false, true);
                return;
            }
            let d = r.json();
            if d["busy"] != true {
                p.cache.insert(key.clone(), d.clone());
            }
            p.show(a, key, d);
        });
    }
    fn show(&mut self, a: &mut App, key: String, d: Value) {
        self.found = d;
        self.loading = false;
        let uid = a.uid();
        if let Some(o) = a.stack.iter_mut().find(|o| o.uid == uid) {
            o.path = if key.is_empty() { "/".into() } else { format!("/?q={}", net::enc(&key)) };
        }
        self.shown_q = key;
    }
    fn ask(&mut self, a: &mut App) {
        if !a.signed_in() {
            let next = format!("/?q={}&w=1", net::enc(&self.shown_q));
            // our own page is lent out while a tap runs, so move on right after it
            a.after(0, move |a| a.go(&format!("/login?next={}", net::enc(&next))));
            return;
        }
        (self.asking, self.err) = (true, String::new());
        let uid = a.uid();
        net::action("/?/want".into(), net::Body::Form(vec![("q", self.shown_q.clone())]), move |a, r| {
            a.with::<Home>(Some(uid), |p, _| {
                p.asking = false;
                match r {
                    Ok(v) => p.wanted = s(&v, "wanted").into(),
                    Err(e) => p.err = e,
                }
            });
        });
    }
}
impl HasNear for Home {
    fn near(&mut self) -> &mut Near {
        &mut self.near
    }
}
impl Page for Home {
    fn data(&mut self, a: &mut App, d: Value) {
        self.near.here = d["here"].clone();
        let key = norm(s(&d, "q"));
        self.cache.insert(key.clone(), d["found"].clone());
        if norm(&self.q) == key {
            (self.found, self.shown_q) = (d["found"].clone(), key);
        }
        if std::mem::take(&mut self.want) && a.signed_in() && !self.shown_q.is_empty() {
            self.ask(a);
        }
    }
    fn typed(&mut self, a: &mut App, _: &str, v: &str) {
        self.q = v.into();
        a.cancel(self.wait);
        let n = norm(v).chars().count();
        // every keystroke would spend one of the site's few searches a minute, so wait for a pause
        if n != 1 {
            self.wait = a.after_page::<Home>(if n > 0 { 450 } else { 0 }, |p, a| p.run(a));
        }
    }
    fn enter(&mut self, a: &mut App, _: &str) {
        self.run(a);
        java::hide_keys();
    }
    fn view(&self, a: &App) -> Node {
        let f = &self.found;
        let near = &self.near;
        let empty = vec![];
        let people: Vec<&Value> = f["people"].as_array().unwrap_or(&empty).iter().filter(|p| !a.signed_in() || s(p, "id") != a.me()).collect();
        let listings = f["listings"].as_array().unwrap_or(&empty);
        let searching = !self.shown_q.is_empty() && f["busy"] != true;
        let all = arrange(&f["listings"], &near.here, near.by);
        let shown = &all[..all.len().min(12)];
        let close = |v: &[(&Value, Option<f64>)]| v.iter().any(|l| l.1.is_some_and(|d| d < 50.0));
        let lead = searching && !close(&arrange(&f["listings"], &near.here, Sort::Near));
        let q = &self.shown_q;
        let link = |s: &'static str| run("text-accent underline", s);

        let status = if self.failed {
            vec![run("", "search didn’t respond. "), link("try again").tap(on(|p: &mut Home, a| p.run(a)))]
        } else if f["busy"] == true {
            vec![run("", "search is a little busy right now, so here’s what’s new instead.")]
        } else if searching {
            let sum: Vec<String> = [(listings.len(), "listing", "listings"), (people.len(), "person", "people")].iter().filter(|x| x.0 > 0).map(|x| plural(x.0, x.1, x.2)).collect();
            vec![run("", if sum.is_empty() { format!("nothing for “{q}” yet.") } else { format!("{} for “{q}”", sum.join(" · ")) })]
        } else {
            vec![run("", "just type what you’re looking for — we’ll match nearby and remote listings.")]
        };
        let mut out = vec![];
        if !shown.is_empty() {
            out.push(div("", [
                t("shelf", if searching { "products and services" } else if close(shown) { "near you" } else { "just listed" }),
                div(TWO, shown.iter().map(|(l, d)| listing_card(l, *d, near.here["ip"] == true)).collect::<Vec<_>>()),
            ]));
        } else if !listings.is_empty() {
            out.push(rich("text-[13px] text-mute", [
                run("", format!("nothing {} yet. ", if near.by == Sort::Remote { "remote or shippable" } else { "near you" })),
                link("show best match").tap(on(|p: &mut Home, _| p.near.by = Sort::Best)),
            ]));
        }
        if !people.is_empty() {
            out.push(div("", [
                t("shelf", "people"),
                div(TWO, people.iter().map(|p| {
                    let sub: Vec<&str> = [s(p, "g"), s(p, "at")].into_iter().filter(|x| !x.is_empty()).collect();
                    div("card person relative flex flex-col", [
                        div("flex items-baseline justify-between gap-3", [
                            t("min-w-0 text-[16px] font-medium", s(p, "n").to_string()),
                            p["s"].as_f64().map_or(none(), |v| t("shrink-0 text-[12px] text-accent", format!("{}% match", (v * 100.0).round()))),
                        ]),
                        if sub.is_empty() { none() } else { t("mt-0.5 text-[12px] text-mute", sub.join(" · ")) },
                        if s(p, "a").is_empty() { none() } else { t("line-clamp-3 mt-2 text-[13px] leading-[1.55] text-ink-soft", s(p, "a").to_string()) },
                        t("btn relative mt-3 self-start", "message").go(chat_url(s(p, "n"), s(p, "id"))),
                    ]).go(format!("/@{}", s(p, "n")))
                }).collect::<Vec<_>>()),
            ]));
        }
        if lead {
            out.push(div("card border-accent flex flex-col gap-4 p-6 sm:flex-row sm:items-center", if !self.wanted.is_empty() && norm(&self.wanted) == *q {
                vec![icon("check", 22.0, "text-accent"), t("flex-1 text-[15px]", format!("got it — we’ll message you as soon as someone lists “{}”.", self.wanted))]
            } else {
                let pl = s(&near.here, "pl");
                vec![
                    div("sm:flex-1", [
                        t("text-[19px]", format!("nobody {} has listed “{q}” yet.", if pl.is_empty() { "nearby".into() } else { format!("around {pl}") })),
                        t("mt-1 text-[13.5px] text-ink-soft", "leave a heads-up and we’ll message you when someone posts it."),
                        if self.err.is_empty() { none() } else { t("mt-2 text-sm text-danger", self.err.clone()) },
                    ]),
                    div("", [div("btn btn-amber shrink-0 disabled:opacity-50", [icon("bell-ring", 15.0, ""), t("", if self.asking { "saving…" } else { "let me know when someone posts it" })]).tap(on(|p: &mut Home, a| p.ask(a))).off(self.asking)]),
                ]
            }));
        }
        out.push(div("card mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8", [
            div("sm:flex-1", [
                t("text-[22px] tracking-[-0.01em]", "got something to sell or offer?"),
                t("mt-1.5 max-w-[48ch] text-[14px] leading-[1.6] text-ink-soft", "post it in a minute and get your own link to share. people nearby can find you — or anyone, if you ship or work online. completely free."),
            ]),
            div("btn btn-amber shrink-0", [icon("plus", 15.0, ""), t("", "post a listing")]).go("/new"),
        ]));
        out.push(div("", [
            t("shelf", "common questions"),
            div("grid grid-cols-1 gap-2", FAQ.iter().enumerate().map(|(i, (q, ans))| {
                let up = self.open.contains(&i);
                div("card px-4 py-3", [
                    t("text-[14px] text-ink", format!("{} {q}", if up { "▾" } else { "▸" })),
                    if up { t("mt-5 text-[13.5px] leading-[1.65] text-ink-soft", *ans) } else { none() },
                ]).tap(on(move |p: &mut Home, _| {
                    if !p.open.remove(&i) {
                        p.open.insert(i);
                    }
                }))
            }).collect::<Vec<_>>()),
        ]));
        let doc = |s: &'static str, h: &'static str| run("text-accent underline underline-offset-2", s).go(h);
        out.push(rich("text-[13px] leading-[1.7] text-mute", [
            run("", "for developers and agents: the "), doc("api docs", "/docs"), run("", " cover the public search API, and "),
            Run { cls: "text-accent underline underline-offset-2 font-mono".into(), ..doc("/mcp", "/docs#mcp") }, run("", " is the MCP server."),
        ]));

        let first = if a.e.w >= 640.0 { "find what you need,\nnear you or " } else { "find what you need, near you or " };
        div("mx-auto w-full max-w-[900px] pb-16", [
            div("sm:pt-8", [
                rich("display text-[clamp(32px,6vw,56px)] whitespace-pre-line", [run("", first), run("text-accent", "anywhere.")]),
                div("relative mt-7", [
                    div("flex w-full items-center h-[60px] pl-[48px] pr-[56px] rounded-[16px] border border-line-2 bg-panel-solid focus-within:border-accent focus-within:ring-accent-soft", [
                        field("w-full text-[17px]", Field { key: "into".into(), value: self.q.clone(), hint: "try phone repair, logo design, leather bag…".into(), max: 120, kind: 4, dots: true, ..Default::default() }),
                    ]),
                    icon("search", 20.0, "absolute top-1/2 left-4 -translate-y-1/2 text-mute"),
                    div("absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1", [
                        if self.loading { icon("loader-circle", 18.0, "spin mr-2 text-mute") } else if !self.q.is_empty() {
                            div("flex h-10 w-10 items-center justify-center rounded-full text-mute", [icon("x", 17.0, "")]).label("clear search").tap(on(|p: &mut Home, a| {
                                p.q.clear();
                                p.run(a);
                            }))
                        } else { none() },
                    ]),
                ]),
                div("mt-3", [near_bar::<Home>(near)]),
                rich("mt-4 min-h-5 text-[12.5px] text-mute", status),
            ]),
            div(if self.loading { "mt-6 grid grid-cols-1 gap-10 opacity-55" } else { "mt-6 grid grid-cols-1 gap-10" }, out),
        ])
    }
}

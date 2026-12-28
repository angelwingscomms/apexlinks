//! One listing: src/lib/components/ListingPage.svelte
use super::*;
use crate::app::on;

pub struct Listing {
    d: Value,
    k: &'static str,
    at: usize,
    telling: bool,
    told: Option<i64>,
    err: String,
}
impl Listing {
    pub fn new(path: &str) -> Listing {
        Listing { d: Value::Null, k: if path.starts_with("/products") { "p" } else { "s" }, at: 0, telling: false, told: None, err: String::new() }
    }
    fn act(&mut self, a: &mut App, what: &'static str) {
        self.err.clear();
        let (uid, i) = (a.uid(), s(&self.d["l"], "i").to_string());
        let url = format!("/{}s/{i}?/{what}", noun(self.k));
        net::action(url, net::Body::Form(vec![("i", i)]), move |a, r| {
            if let (Ok(v), "remove") = (&r, what) {
                net::forget_pages();
                let to = if s(v, "to").is_empty() { "/me" } else { s(v, "to") }.to_string();
                return a.replace(&to);
            }
            a.with::<Listing>(Some(uid), |p, _| {
                p.telling = false;
                match r {
                    Ok(v) => p.told = v["told"].as_i64(),
                    Err(e) => p.err = e,
                }
            });
        });
    }
}
impl Page for Listing {
    fn data(&mut self, _: &mut App, d: Value) {
        self.d = d;
    }
    fn slid(&mut self, _: &mut App, at: usize) {
        self.at = at;
    }
    fn view(&self, a: &App) -> Node {
        let l = &self.d["l"];
        let (name, h) = (noun(self.k), s(l, "h"));
        let base = format!("/{name}s");
        let url = format!("{}{base}/{}", net::ORIGIN, s(l, "i"));
        let price = l["pa"].as_f64().filter(|_| !s(l, "cu").is_empty()).map(|p| money(p, s(l, "cu"))).unwrap_or_default();
        let mine = a.signed_in() && a.me() == s(l, "u");
        let all: Vec<String> = l["ph"].as_array().into_iter().flatten().filter_map(|p| p.as_str()).map(|p| photo(p, false)).collect();
        let ph: Vec<&String> = all.iter().filter(|u| !broken(u)).collect();
        let title = s(l, "n").to_string();
        let wa = if s(l, "wa").is_empty() { String::new() } else { format!("https://wa.me/{}?text={}", s(l, "wa"), net::enc(&format!("hi! I saw “{title}” on apexlinks: {url}"))) };
        let talk = |label: &'static str| {
            div("flex flex-wrap gap-2", [
                if wa.is_empty() { none() } else { div("btn btn-amber min-h-11", [icon("message-circle", 16.0, ""), t("", label)]).go(wa.clone()) },
                div(if wa.is_empty() { "btn min-h-11 btn-amber" } else { "btn min-h-11" }, [t("", format!("message @{h}")), icon("arrow-right", 16.0, "")]).go(format!("/@chat/{h}")),
            ])
        };
        let mut out = vec![div("flex items-center justify-between gap-3", [
            div("inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft", [icon("arrow-left", 15.0, ""), t("", format!("all {name}s"))]).go(base.clone()),
            div("btn min-h-11", [icon("share-2", 15.0, ""), t("", "share")]).tap({
                let (title, url) = (title.clone(), url.clone());
                move |_| java::up("share", &[&title, &url], &[])
            }),
        ])];
        if !ph.is_empty() {
            let mut g = vec![div("flex overflow-x-auto rounded-[18px] bg-panel", ph.iter().map(|u| img("flex-none w-full aspect-[1.33333] max-h-[70vh]", (*u).clone())).collect::<Vec<_>>()).key("gallery").slides()];
            if ph.len() > 1 {
                g.push(div("flex justify-center gap-1.5", (0..ph.len()).map(|i| div(if i == self.at { "w-[6px] h-[6px] rounded-full bg-accent" } else { "w-[6px] h-[6px] rounded-full bg-line-2" }, [])).collect::<Vec<_>>()));
            }
            out.push(div("space-y-2", g));
        }
        let mut facts = vec![];
        if !s(l, "pl").is_empty() {
            facts.push(div("flex items-center gap-1.5", [icon("map-pin", 14.0, ""), t("", s(l, "pl").to_string())]));
        }
        if l["r"] == true {
            facts.push(div("flex items-center gap-1.5 text-accent", [icon("globe", 14.0, ""), t("", if self.k == "p" { "ships, or online" } else { "works remotely" })]));
        }
        out.push(div("space-y-3", [
            t("eyebrow", name),
            t("h1", title),
            if price.is_empty() { t("text-sm text-mute", "no price listed. ask in a message.") } else { t("text-2xl text-ink tabular-nums", price.clone()) },
            div("flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft", facts),
            if mine { none() } else { div("pt-2", [talk("whatsapp")]) },
        ]));
        out.push(rich("max-w-prose whitespace-pre-wrap text-base leading-relaxed text-ink-soft", links(s(l, "a"), "text-accent underline underline-offset-2")));
        if mine && (price.is_empty() || all.is_empty()) {
            let need: Vec<&str> = [(all.is_empty(), "photos"), (price.is_empty(), "a price")].iter().filter(|x| x.0).map(|x| x.1).collect();
            out.push(rich("card p-4 text-sm text-ink-soft", [
                run("", format!("add {} so buyers message you. ", need.join(" and "))),
                run("text-accent underline", "edit listing").go(format!("/new?i={}", s(l, "i"))),
            ]));
        }
        if !self.err.is_empty() {
            out.push(t("text-sm text-danger", self.err.clone()));
        }
        let waiting = self.d["waiting"].as_i64().unwrap_or(0);
        let folk = |n: i64| if n == 1 { "person" } else { "people" };
        if mine && (waiting > 0 || self.told.is_some()) {
            out.push(div("card border-accent flex flex-wrap items-center justify-between gap-4 p-6", match self.told {
                Some(n) => vec![
                    t("text-base", if n > 0 { format!("sent to {n} {}. replies land in your chats.", folk(n)) } else { "nobody new is waiting right now.".into() }),
                    if n > 0 { t("btn min-h-11", "open chats").go("/chats") } else { none() },
                ],
                None => vec![
                    div("space-y-1", [t("text-base text-ink", format!("{waiting} {} asked for this.", folk(waiting))), t("text-sm text-ink-soft", "send them your listing. they get it as a message.")]),
                    div("btn btn-amber min-h-11 disabled:opacity-50", [icon("send", 15.0, ""), t("", if self.telling { "sending…".into() } else { format!("send to {waiting}") })]).tap(on(|p: &mut Listing, a| {
                        p.telling = true;
                        p.act(a, "tell");
                    })).off(self.telling),
                ],
            }));
        }
        out.push(div("card flex flex-wrap items-center justify-between gap-4 p-6", [
            div("min-w-0 space-y-1", [
                t("text-sm text-mute", if self.k == "p" { "sold by" } else { "offered by" }),
                rich("text-base text-ink", [run("underline underline-offset-4", format!("@{h}")).go(format!("/@{h}"))]),
                t("text-xs text-mute", format!("listed {}", iso_day(l["d"].as_f64().unwrap_or(0.0)))),
            ]),
            if mine {
                div("flex flex-wrap gap-2", [
                    t("btn min-h-11", "edit").go(format!("/new?i={}", s(l, "i"))),
                    t("btn min-h-11", "remove").tap(move |_| confirm(&format!("remove this {name}?"), on(|p: &mut Listing, a| p.act(a, "remove")))),
                ])
            } else {
                talk("WhatsApp")
            },
        ]));
        let more = self.d["more"].as_array();
        if let Some(m) = more.filter(|m| !m.is_empty()) {
            out.push(div("space-y-3", [
                div("flex items-center justify-between", [t("eyebrow", format!("more {name}s to message")), div("flex min-h-11 items-center text-[12.5px] text-ink-soft", [t("", format!("all {name}s"))]).go(base)]),
                div(TWO, m.iter().map(|x| listing_card(x, None, false)).collect::<Vec<_>>()),
            ]));
        }
        div("mx-auto max-w-3xl space-y-8 py-4", out)
    }
}

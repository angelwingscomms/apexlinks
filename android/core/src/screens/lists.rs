//! The products and services shelves: src/lib/components/Listings.svelte
use super::*;

pub struct Lists {
    d: Value,
    q: String,
    near: Near,
    k: &'static str,
}
impl Lists {
    pub fn new(path: &str) -> Lists {
        Lists { d: Value::Null, q: net::param(path, "q"), near: Near::default(), k: if path.starts_with("/products") { "p" } else { "s" } }
    }
}
impl HasNear for Lists {
    fn near(&mut self) -> &mut Near {
        &mut self.near
    }
}
impl Page for Lists {
    fn data(&mut self, _: &mut App, d: Value) {
        self.near.here = d["here"].clone();
        self.d = d;
    }
    fn typed(&mut self, _: &mut App, _: &str, v: &str) {
        self.q = v.into();
    }
    fn enter(&mut self, a: &mut App, _: &str) {
        let base = if self.k == "p" { "/products" } else { "/services" };
        let q = net::enc(self.q.trim());
        a.go(&if q.is_empty() { base.to_string() } else { format!("{base}?q={q}") });
    }
    fn view(&self, _: &App) -> Node {
        let name = noun(self.k);
        let shown = arrange(&self.d["l"], &self.near.here, self.near.by);
        let rough = self.near.here["ip"] == true;
        let q = s(&self.d, "q");
        let intro = if self.k == "p" {
            "browse things people make and sell, message them directly, or list your own for free."
        } else {
            "find someone who can help and message them directly — or post what you do for free."
        };
        let new = format!("/new?k={}", self.k);
        let how = if self.k == "p" {
            "every product here is listed by a real person who makes or sells it: handmade goods, food, art, clothing, gadgets and small-batch things you will not find in a supermarket. each listing page has the full description, the price if one is set, the place it ships from, and the owner's handle."
        } else {
            "every service here is offered by a real person: repairs, design, tutoring, photography, cleaning, coding, catering and more. each listing page has what they do, the price if one is set, the area they work in, and the owner's handle."
        };
        div("mx-auto max-w-[900px] space-y-6 py-4", [
            div("flex flex-wrap items-start justify-between gap-5", [
                div("space-y-3", [t("h1", format!("{name}s")), t("max-w-prose text-base leading-relaxed text-ink-soft", intro)]),
                div("btn btn-amber min-h-11", [icon("plus", 16.0, ""), t("", format!("post a {name}"))]).go(new.clone()),
            ]),
            div("flex gap-2", [
                field("field min-h-11 min-w-0 flex-1 text-base", Field { key: "q".into(), value: self.q.clone(), hint: "what are you looking for?".into(), max: 200, kind: 4, ..Default::default() }),
                div("btn min-h-11", [icon("search", 16.0, "")]).tap(|a| a.enter("q")).label("search"),
            ]),
            near_bar::<Lists>(&self.near),
            if !s(&self.d, "e").is_empty() {
                t("card p-6 text-danger", s(&self.d, "e").to_string())
            } else if !shown.is_empty() {
                div(TWO, shown.iter().map(|(l, d)| listing_card(l, *d, rough)).collect::<Vec<_>>())
            } else {
                div("card flex flex-col items-start gap-3 p-8", [
                    t("text-xl", if self.d["l"].as_array().is_some_and(|l| !l.is_empty()) { format!("no {name}s match that filter") } else if !q.is_empty() { format!("nobody has listed “{q}” yet") } else { format!("be the first to post a {name}") }),
                    div("btn btn-amber", [icon("plus", 15.0, ""), t("", "post yours free")]).go(new),
                ])
            },
            div("card space-y-3 p-6 text-[14px] leading-[1.7] text-ink-soft", [
                t("text-[18px] text-ink", format!("how {name}s work on apexlinks")),
                t("", how),
                t("", "message the person directly from their listing or profile, agree the details between you, and meet in public for a local handoff. apexlinks takes no commission and sits in the middle of no payment: price, delivery and payment are agreed with the other person."),
                t("", "listing is free and browsing needs no account. set your area with the near bar to rank what is close, remote or shipping to you, and search in plain words rather than exact keywords."),
            ]),
        ])
    }
}

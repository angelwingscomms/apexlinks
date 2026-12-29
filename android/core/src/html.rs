//! Turns the site's reading pages (about, docs, blog …) into native nodes. They carry the same
//! style words the engine reads, so a changed page shows up here with no new app.
use crate::icons::ICONS;
use crate::ui::*;

pub enum El {
    Text(String),
    Tag(Tag),
}
pub struct Tag {
    name: String,
    attrs: Vec<(String, String)>,
    kids: Vec<El>,
}
impl Tag {
    fn attr(&self, k: &str) -> &str {
        self.attrs.iter().find(|a| a.0 == k).map_or("", |a| a.1.as_str())
    }
}

pub fn unescape(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(i) = rest.find('&') {
        o.push_str(&rest[..i]);
        rest = &rest[i..];
        let Some(j) = rest.find(';').filter(|j| *j < 10) else {
            o.push('&');
            rest = &rest[1..];
            continue;
        };
        let e = &rest[1..j];
        let c = match e {
            "amp" => Some('&'),
            "lt" => Some('<'),
            "gt" => Some('>'),
            "quot" => Some('"'),
            "apos" => Some('\''),
            "nbsp" => Some('\u{a0}'),
            _ => e.strip_prefix("#x").and_then(|h| u32::from_str_radix(h, 16).ok()).or_else(|| e.strip_prefix('#').and_then(|n| n.parse().ok())).and_then(char::from_u32),
        };
        match c {
            Some(c) => o.push(c),
            None => o.push_str(&rest[..=j]),
        }
        rest = &rest[j + 1..];
    }
    o + rest
}

/// everything inside <main>
pub fn parse(page: &str) -> Vec<El> {
    let a = page.find("<main").and_then(|i| page[i..].find('>').map(|j| i + j + 1)).unwrap_or(0);
    let b = page.rfind("</main>").unwrap_or(page.len());
    let mut s = &page[a..b.max(a)];
    let mut open: Vec<Tag> = vec![Tag { name: String::new(), attrs: vec![], kids: vec![] }];
    while !s.is_empty() {
        let i = s.find('<').unwrap_or(s.len());
        if i > 0 {
            open.last_mut().unwrap().kids.push(El::Text(unescape(&s[..i])));
            s = &s[i..];
        } else if s.starts_with("<!--") {
            s = s.find("-->").map_or("", |i| &s[i + 3..]);
        } else if s.starts_with("</") {
            let end = s.find('>').unwrap_or(s.len() - 1);
            let name = &s[2..end];
            if let Some(at) = open.iter().rposition(|t| t.name == name).filter(|i| *i > 0) {
                while open.len() > at {
                    let t = open.pop().unwrap();
                    open.last_mut().unwrap().kids.push(El::Tag(t));
                }
            }
            s = &s[end + 1..];
        } else {
            let mut end = 0;
            let mut q = 0u8;
            for (i, c) in s.bytes().enumerate() {
                match (q, c) {
                    (0, b'"' | b'\'') => q = c,
                    (0, b'>') => {
                        end = i;
                        break;
                    }
                    (x, c) if x == c => q = 0,
                    _ => {}
                }
            }
            if end == 0 {
                break;
            }
            let inner = s[1..end].trim_end_matches('/');
            let (name, mut at) = inner.split_once(char::is_whitespace).unwrap_or((inner, ""));
            let mut attrs = vec![];
            while !at.trim_start().is_empty() {
                at = at.trim_start();
                let e = at.find(|c: char| c == '=' || c.is_whitespace()).unwrap_or(at.len());
                let k = at[..e].to_string();
                at = &at[e..];
                let mut v = "";
                if let Some(x) = at.strip_prefix('=') {
                    let q = x.chars().next().unwrap_or(' ');
                    let (from, to) = if q == '"' || q == '\'' { (1, x[1..].find(q).map_or(x.len(), |i| i + 1)) } else { (0, x.find(char::is_whitespace).unwrap_or(x.len())) };
                    v = &x[from..to];
                    at = x.get(to + from..).unwrap_or("");
                }
                attrs.push((k, unescape(v)));
            }
            let t = Tag { name: name.to_string(), attrs, kids: vec![] };
            if matches!(name, "br" | "hr" | "img" | "input" | "wbr") || s[..end].ends_with('/') {
                open.last_mut().unwrap().kids.push(El::Tag(t));
            } else {
                open.push(t);
            }
            s = &s[end + 1..];
        }
    }
    while open.len() > 1 {
        let t = open.pop().unwrap();
        open.last_mut().unwrap().kids.push(El::Tag(t));
    }
    open.pop().unwrap().kids
}

fn inline(e: &El) -> bool {
    match e {
        El::Text(_) => true,
        El::Tag(t) => {
            matches!(t.name.as_str(), "a" | "span" | "strong" | "b" | "em" | "i" | "code" | "br" | "kbd" | "small" | "time" | "abbr" | "sup" | "sub" | "mark")
                && !t.attr("class").split(' ').any(|c| matches!(c, "flex" | "inline-flex" | "grid" | "block" | "btn" | "card" | "inline-block") || c.starts_with("rounded") || c.starts_with("px-"))
                && t.kids.iter().all(inline)
        }
    }
}

const PROSE: &[(&str, &str)] = &[
    ("h2", "mt-[46.2px] mb-[12.6px] text-[21px] font-medium tracking-[-0.01em] text-ink"),
    ("h3", "mt-[24px] mb-[9px] text-ink"),
    ("p", "mb-[17.25px]"),
    ("strong", "text-ink font-medium"),
    ("em", "text-ink"),
    ("a", "text-accent underline underline-offset-2"),
    ("ul", "mb-[17.25px] pl-[18px]"),
    ("ol", "mb-[17.25px] pl-[18px]"),
    ("li", "mb-[8.25px]"),
    ("blockquote", "my-[22.5px] border-l-2 border-accent pl-[15px] text-ink"),
    ("hr", "my-[37.5px] border-t border-line"),
    ("table", "my-[22.5px] w-full border-t border-l border-line text-[12.3px]"),
    ("tr", "flex items-stretch"),
    ("th", "flex-1 border-r border-b border-line px-[8.6px] py-[6.15px] text-ink font-medium"),
    ("td", "flex-1 border-r border-b border-line px-[8.6px] py-[6.15px]"),
];

fn class(t: &Tag, prose: bool) -> String {
    let mut c = match t.name.as_str() {
        "strong" | "b" if !prose => "font-bold ",
        "code" | "kbd" => "font-mono ",
        "pre" => "flex font-mono whitespace-pre-wrap ",
        "button" => "words ",
        _ => "",
    }
    .to_string();
    if prose {
        if let Some(p) = PROSE.iter().find(|p| p.0 == t.name) {
            c.push_str(p.1);
            c.push(' ');
        }
    }
    c + t.attr("class")
}

fn runs(els: &[El], cls: &str, href: &str, prose: bool, out: &mut Vec<Run>) {
    for e in els {
        match e {
            El::Text(s) => {
                let r = run(cls.to_string(), s.clone());
                out.push(if href.is_empty() { r } else { r.go(href) });
            }
            El::Tag(t) if t.name == "br" => out.push(run("whitespace-pre-line", "\n")),
            El::Tag(t) => {
                let c = format!("{cls} {}", class(t, prose));
                runs(&t.kids, c.trim(), if t.name == "a" { t.attr("href") } else { href }, prose, out);
            }
        }
    }
}

pub fn nodes(els: &[El], prose: bool) -> Vec<Node> {
    let mut out = vec![];
    for e in els {
        match e {
            El::Text(s) if s.trim().is_empty() => {}
            El::Text(s) => out.push(t("", s.clone())),
            El::Tag(t) => out.push(one(t, prose)),
        }
    }
    out
}

fn one(tag: &Tag, prose: bool) -> Node {
    let cls = class(tag, prose);
    let has = |k: &str| cls.split(' ').any(|c| c == k);
    if tag.name == "svg" {
        let n = ICONS.iter().find(|i| tag.attr("class").split(' ').any(|c| c.strip_prefix("lucide-") == Some(i.0)));
        return n.map_or(none(), |n| icon(n.0, tag.attr("width").parse().unwrap_or(16.0), ""));
    }
    if matches!(tag.name.as_str(), "style" | "script" | "input" | "form" | "img") {
        return none();
    }
    let prose = prose || has("prose");
    let flexed = has("flex") || has("inline-flex") || has("grid") || has("btn");
    let n = if tag.name == "pre" {
        let mut r = vec![];
        runs(&tag.kids, "", "", prose, &mut r);
        div(cls.clone(), [rich("shrink-0", r)]) // code keeps its lines and slides sideways
    } else if !flexed && tag.kids.iter().all(inline) && !tag.kids.is_empty() {
        let mut r = vec![];
        runs(&tag.kids, "", "", prose, &mut r);
        rich(cls.clone(), r)
    } else if !flexed && tag.kids.iter().any(|k| matches!(k, El::Text(s) if !s.trim().is_empty())) {
        // words next to boxes: keep each stretch of words together
        let (mut out, mut from) = (vec![], 0);
        for i in 0..=tag.kids.len() {
            if i == tag.kids.len() || !inline(&tag.kids[i]) {
                let mut r = vec![];
                runs(&tag.kids[from..i], "", "", prose, &mut r);
                if r.iter().any(|r| !r.s.trim().is_empty()) {
                    out.push(rich("", r));
                }
                if let Some(El::Tag(t)) = tag.kids.get(i) {
                    out.push(one(t, prose));
                }
                from = i + 1;
            }
        }
        div(cls.clone(), out)
    } else {
        let mut kids = nodes(&tag.kids, prose);
        if tag.name == "ul" && (prose || has("list-disc")) || tag.name == "ol" {
            let mut n = 0;
            let items = std::mem::take(&mut kids);
            let li: Vec<&Tag> = tag.kids.iter().filter_map(|k| if let El::Tag(t) = k { Some(t) } else { None }).collect();
            for (k, t0) in items.into_iter().zip(li) {
                n += 1;
                let c = class(t0, prose);
                let mut k = k;
                k.cls = "".into();
                let mark = if tag.name == "ol" { t("absolute top-0 right-full whitespace-nowrap", format!("{n}. ")) } else { t("disc absolute top-0 left-0", "•") };
                kids.push(div(format!("relative {c}"), [mark, k]));
            }
        }
        div(cls.clone(), kids)
    };
    match (tag.name.as_str(), tag.attr("href")) {
        ("a", h) if !h.is_empty() => n.go(h),
        ("button", _) if cls.contains("btn") => n.tap(|a| {
            let u = format!("{}{}", crate::net::ORIGIN, a.here());
            crate::java::up("share", &["apexlinks", &u], &[]);
        }),
        _ => n,
    }
}

/// what is inside a tag, as nodes
pub fn inside(t: &Tag) -> Vec<Node> {
    nodes(&t.kids, false)
}

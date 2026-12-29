//! A screen is a tree of nodes. This lays it out like CSS does and turns it into short lists of
//! numbers ("box here, words there") that the Java side paints. Nothing runs between changes.
use crate::app::App;
use crate::icons::ICONS;
use crate::tw::{Env, Sty, color, real};
use std::borrow::Cow;
use std::cell::RefCell;
use std::collections::HashMap;
use std::hash::{BuildHasher, BuildHasherDefault, DefaultHasher, Hash, Hasher};
use std::rc::Rc;
use taffy::prelude::*;
use taffy::geometry::Point;
use taffy::style::Overflow;

pub type Tap = Rc<dyn Fn(&mut App)>;
pub type Str = Cow<'static, str>;

#[derive(Default)]
pub struct Run {
    pub s: Str,
    pub cls: Str,
    pub tap: Option<Tap>,
}

/// a place to type. Android's own text box sits on top of it, so every keyboard works
#[derive(Clone, Default)]
pub struct Field {
    pub key: Str,
    pub value: String,
    pub hint: Str,
    pub max: i32,
    /// 0 text, 1 email, 2 password, 3 digits, 4 search, 5 phone, 6 message, 7 decimal, 8 pin, 9 off
    pub kind: i32,
    pub lines: bool,
    /// a box this many lines tall; 0 grows with what is typed
    pub rows: i32,
    /// a hint too long for the box ends in … instead of running off its edge
    pub dots: bool,
}

pub enum Kind {
    Box,
    Text(Vec<Run>),
    Icon(&'static str, f32),
    Img(String),
    Field(Field),
    Video(String),
}

pub struct Node {
    pub cls: Str,
    pub kind: Kind,
    pub kids: Vec<Node>,
    pub tap: Option<Tap>,
    pub hold: Option<Tap>,
    pub key: u32,
    pub label: Str,
    pub on: Option<&'static str>,
    pub keep: bool, // a tap here leaves the keyboard up
    pub end: i32, // 1: a list that opens on its last line, 2: stops on whole slides
}

fn node(cls: impl Into<Str>, kind: Kind, kids: Vec<Node>) -> Node {
    Node { cls: cls.into(), kind, kids, tap: None, hold: None, key: 0, label: "".into(), on: None, keep: false, end: 0 }
}
pub fn div(cls: impl Into<Str>, kids: impl Into<Vec<Node>>) -> Node {
    node(cls, Kind::Box, kids.into())
}
pub fn t(cls: impl Into<Str>, s: impl Into<Str>) -> Node {
    node(cls, Kind::Text(vec![run("", s)]), vec![])
}
pub fn rich(cls: impl Into<Str>, runs: impl Into<Vec<Run>>) -> Node {
    node(cls, Kind::Text(runs.into()), vec![])
}
pub fn run(cls: impl Into<Str>, s: impl Into<Str>) -> Run {
    Run { s: s.into(), cls: cls.into(), tap: None }
}
pub fn icon(name: &'static str, size: f32, cls: impl Into<Str>) -> Node {
    node(cls, Kind::Icon(name, size), vec![])
}
pub fn img(cls: impl Into<Str>, url: impl Into<String>) -> Node {
    node(cls, Kind::Img(url.into()), vec![])
}
pub fn field(cls: impl Into<Str>, f: Field) -> Node {
    node(cls, Kind::Field(f), vec![])
}
pub fn video(cls: impl Into<Str>, id: impl Into<String>) -> Node {
    node(cls, Kind::Video(id.into()), vec![])
}
pub fn none() -> Node {
    node("hidden", Kind::Box, vec![])
}

impl Run {
    pub fn tap(mut self, f: impl Fn(&mut App) + 'static) -> Run {
        self.tap = Some(Rc::new(f));
        self
    }
    pub fn go(self, path: impl Into<String>) -> Run {
        let p = path.into();
        self.tap(move |a| a.go(&p))
    }
}
impl Node {
    pub fn tap(mut self, f: impl Fn(&mut App) + 'static) -> Node {
        self.tap = Some(Rc::new(f));
        self
    }
    pub fn hold(mut self, f: impl Fn(&mut App) + 'static) -> Node {
        self.hold = Some(Rc::new(f));
        self
    }
    pub fn go(self, path: impl Into<String>) -> Node {
        let p = path.into();
        self.tap(move |a| a.go(&p))
    }
    pub fn label(mut self, s: impl Into<Str>) -> Node {
        self.label = s.into();
        self
    }
    /// what makes a scrolling part keep its place between two paints
    pub fn key(mut self, s: impl Hash) -> Node {
        self.key = hash(&s) as u32;
        self
    }
    pub fn off(mut self, off: bool) -> Node {
        if off {
            (self.on, self.tap) = (Some("disabled"), None);
        }
        self
    }
    pub fn keep(mut self) -> Node {
        self.keep = true;
        self
    }
    pub fn at_end(mut self) -> Node {
        self.end = 1;
        self
    }
    pub fn slides(mut self) -> Node {
        self.end = 2;
        self
    }
}

type Fast = BuildHasherDefault<DefaultHasher>;
pub fn hash(v: &impl Hash) -> u64 {
    Fast::default().hash_one(v)
}

/// text settings that flow from a box to everything inside it
#[derive(Clone, Copy, PartialEq)]
struct Inh {
    fg: u32,
    fs: f32,
    fw: u32,
    ls: f32, // css pixels
    lh: f32,
    al: u8,
    ws: u8,
    ul: bool,
    ul_off: f32,
    ul_c: Option<u32>,
    mono: bool,
    tnum: bool,
    words: bool,
    it: bool,
    btn: bool, // inside something that can be tapped
}

impl Inh {
    fn with(mut self, s: &Sty) -> Inh {
        if let Some(v) = s.fs {
            self.fs = v;
        }
        if let Some(v) = s.ls {
            self.ls = v * self.fs;
        }
        self.fg = s.fg.unwrap_or(self.fg);
        self.fw = s.fw.unwrap_or(self.fw);
        self.lh = s.lh.unwrap_or(self.lh);
        self.al = s.al.unwrap_or(self.al);
        self.ws = s.ws.unwrap_or(self.ws);
        self.ul = s.ul.unwrap_or(self.ul);
        self.ul_off = s.ul_off.unwrap_or(self.ul_off);
        self.ul_c = s.ul_c.or(self.ul_c);
        self.mono = s.mono.unwrap_or(self.mono);
        self.tnum = s.tnum.unwrap_or(self.tnum);
        self.words = s.words.unwrap_or(self.words);
        self.it = s.it.unwrap_or(self.it);
        self
    }
    fn line(&self) -> f32 {
        self.lh * self.fs
    }
    fn face(&self) -> i32 {
        self.fw as i32 | (self.mono as i32) << 16 | (self.tnum as i32) << 17 | (self.it as i32) << 18
    }
}

/// one stretch of same-looking words on one line
pub struct Seg {
    run: usize,
    a: i32,
    b: i32,
    x: f32,
    w: f32,
}
pub struct Line {
    segs: Vec<Seg>,
    w: f32,
}
pub struct Para {
    s: String,
    lines: Vec<Line>,
    w: f32,
    min: f32, // the widest piece that can't be split
    rule: Vec<f32>,
}

/// Android measures the letters, with the same text engine that will draw them
pub trait Wrap {
    /// runs: end, size, letter spacing (em), face. Gives back each letter's width; -1 - width where
    /// a line may end just before it (only told for texts with more than plain letters)
    fn rule(&self, s: &str, runs: &[f32]) -> Vec<f32>;
}

struct Item<'a> {
    n: &'a Node,
    s: Rc<Sty>,
    inh: Inh,
    runs: Vec<(Inh, String)>,
    para: Option<Rc<Para>>,
    clip: Option<Rc<Para>>,
}

#[derive(Default)]
pub struct Layer {
    pub id: i32,
    pub parent: i32,
    pub geo: [i32; 9], // x y w h content-w content-h axis anim end(1 newest at the foot, 2 slides, 3 blurs what is under it)
    pub ops: Vec<i32>,
    pub strs: Vec<String>,
    pub fields: Vec<(Field, [f32; 9])>, // x y w h size ls colour hint-colour face
    pub videos: Vec<(String, [i32; 4], f32)>,
    pub hits: Vec<Hit>,
    pub says: Vec<([i32; 4], String, bool)>,
}
pub struct Hit {
    pub r: [f32; 4],
    pub tap: Option<Tap>,
    pub hold: Option<Tap>,
    pub keep: bool,
}

#[derive(Default)]
pub struct Cache {
    sty: HashMap<(Str, u8), Rc<Sty>, Fast>,
    para: HashMap<u64, Rc<Para>, Fast>,
    env: Option<Env>,
}

const NONE: Point<f32> = Point { x: 0.0, y: 0.0 };

pub struct Ui<'a> {
    e: Env,
    c: &'a RefCell<Cache>,
    j: &'a dyn Wrap,
    items: Vec<Item<'a>>,
    tree: TaffyTree<usize>,
    pub layers: Vec<Layer>,
    focus: &'a str,
}

fn bits(f: f32) -> i32 {
    f.to_bits() as i32
}

impl<'a> Ui<'a> {
    pub fn show(e: Env, c: &'a RefCell<Cache>, j: &'a dyn Wrap, root: &'a Node, focus: &'a str) -> Vec<Layer> {
        {
            let mut k = c.borrow_mut();
            if k.env != Some(e) {
                (k.sty, k.env) = (Default::default(), Some(e));
            }
            if k.para.len() > 4000 {
                k.para.clear();
            }
        }
        let mut u = Ui { e, c, j, items: Vec::with_capacity(512), tree: TaffyTree::with_capacity(512), layers: vec![], focus };
        u.tree.disable_rounding();
        let inh = Inh {
            fg: color(&e, "ink", 0).unwrap(), fs: 13.5, fw: 400, ls: -0.135, lh: 1.5, al: 0, ws: 0,
            ul: false, ul_off: 0.0, ul_c: None, mono: false, tnum: false, words: false, it: false, btn: false,
        };
        let id = u.build(root, inh, None, 0.0).unwrap();
        let size = Size { width: AvailableSpace::Definite(e.w * e.d), height: AvailableSpace::Definite(e.h * e.d) };
        let Ui { tree, items, .. } = &mut u;
        let r = tree.compute_layout_with_measure(id, size, |inp, _, ctx, st| {
            let mut base = None;
            let it = ctx.map(|i| &mut items[*i]);
            let mut out = taffy::compute_leaf_layout(inp, st, |_, _| 0.0, |known, avail| match it {
                Some(it) => {
                    let (sz, b) = measure(it, known, avail, e.d, c, j);
                    base = b;
                    sz
                }
                None => Size::ZERO,
            });
            let pad = |v: LengthPercentage| v.into_raw().value();
            out.baselines = taffy::Baselines::from_first(base.map(|b| b + pad(st.padding.top) + pad(st.border.top)));
            out
        });
        r.unwrap();
        u.layers.push(Layer { geo: [0, 0, (e.w * e.d) as i32, (e.h * e.d) as i32, 0, 0, 0, 0, 0], ..Default::default() });
        u.paint(id, NONE, 0);
        u.layers
    }

    fn sty(&self, n: &Node) -> Rc<Sty> {
        let on: &[&str] = match (&n.kind, n.on) {
            (_, Some(s)) => &[s],
            (Kind::Field(f), _) if f.key == self.focus => &["focus"],
            _ if n.cls.contains("focus-within:") && has(n, self.focus) => &["focus-within"],
            _ => &[],
        };
        let k = (n.cls.clone(), on.first().map_or(0, |s| s.len() as u8));
        let mut c = self.c.borrow_mut();
        c.sty.entry(k).or_insert_with(|| Rc::new(Sty::parse(&self.e, &n.cls, on))).clone()
    }

    fn build(&mut self, n: &'a Node, inh: Inh, parent: Option<&taffy::Style>, space: f32) -> Option<NodeId> {
        let s = self.sty(n);
        if s.t.display == Display::None {
            return None;
        }
        let mut inh = inh.with(&s);
        inh.btn = !n.cls.starts_with("layer") && (inh.btn || n.tap.is_some());
        if let Kind::Field(_) = n.kind {
            inh.fs = inh.fs.max(16.0); // no box is smaller, on a touch screen
        }
        let mut st = s.t.clone();
        let d = self.e.d;
        if space > 0.0 && st.position != Position::Absolute && st.margin.top == LengthPercentageAuto::length(0.0) {
            st.margin.top = LengthPercentageAuto::length(space);
        }
        let in_block = parent.is_none_or(|p| p.display == Display::Block);
        if s.inline && in_block && st.size.width.is_auto() {
            st.size.width = Dimension::fit_content();
        }
        // the scrolling part of a column may be shorter than what is in it
        if (st.overflow.x == Overflow::Scroll || st.overflow.y == Overflow::Scroll) && st.min_size.height.is_auto() {
            st.min_size.height = LengthPercentageAuto::length(0.0);
        }
        let mut runs = vec![];
        match &n.kind {
            Kind::Text(rs) => {
                let mut bol = true;
                for r in rs {
                    let ri = if r.cls.is_empty() { inh } else { inh.with(&self.c.borrow_mut().sty.entry((r.cls.clone(), 0)).or_insert_with(|| Rc::new(Sty::parse(&self.e, &r.cls, &[]))).clone()) };
                    let op = self.c.borrow().sty.get(&(r.cls.clone(), 0)).map_or(1.0, |s| s.op);
                    let ri = Inh { fg: ri.fg & 0xffffff | (((ri.fg >> 24) as f32 * op) as u32) << 24, ..ri };
                    runs.push((ri, squash(&r.s, inh.ws, &mut bol)));
                }
                // a trailing space never counts
                if inh.ws < 2 {
                    if let Some(l) = runs.last_mut() {
                        l.1.truncate(l.1.trim_end().len());
                    }
                }
            }
            Kind::Icon(_, z) => {
                let z = Dimension::length(z * d);
                st.size = Size { width: z, height: z };
                st.flex_shrink = 0.0;
            }
            Kind::Field(f) => {
                inh.ws = 2;
                let tail = if f.value.ends_with('\n') { "\u{200b}" } else { "" };
                runs.push((inh, if f.lines && f.rows == 0 { format!("{}{tail}", f.value) } else { String::new() }));
            }
            _ => {}
        }
        let mut kids = Vec::with_capacity(n.kids.len());
        let mut inline = false;
        for k in &n.kids {
            if let Some(id) = self.build(k, inh, Some(&st), if kids.is_empty() { 0.0 } else { s.space }) {
                inline |= self.items[*self.tree.get_node_context(id).unwrap()].s.inline;
                kids.push(id);
            }
        }
        if inline && st.display == Display::Block && inh.al > 0 {
            st.text_align = if inh.al == 1 { taffy::TextAlign::LegacyCenter } else { taffy::TextAlign::LegacyRight };
        }
        self.items.push(Item { n, s, inh, runs, para: None, clip: None });
        let id = self.tree.new_leaf_with_context(st, self.items.len() - 1).unwrap();
        self.tree.set_children(id, &kids).unwrap();
        Some(id)
    }

    fn paint(&mut self, id: NodeId, at: Point<f32>, mut li: usize) {
        let l = *self.tree.layout(id).unwrap();
        let ix = *self.tree.get_node_context(id).unwrap();
        let (n, s, inh) = (self.items[ix].n, self.items[ix].s.clone(), self.items[ix].inh);
        let d = self.e.d;
        let mut x = at.x + l.location.x + s.shift.0 * l.size.width;
        let mut y = at.y + l.location.y + s.shift.1 * l.size.height;
        let (w, h) = (l.size.width, l.size.height);
        let scroll = matches!((s.t.overflow.x, s.t.overflow.y), (Overflow::Scroll, _) | (_, Overflow::Scroll));
        let snap = |x: f32, y: f32| [x.round(), y.round(), (x + w).round(), (y + h).round()];

        if s.layer {
            let id = self.id(li, n);
            let r = snap(x, y);
            let geo = [r[0] as i32, r[1] as i32, (r[2] - r[0]) as i32, (r[3] - r[1]) as i32, 0, 0, 0, s.anim as i32, if s.fog { 3 } else { 0 }];
            let parent = self.layers[li].id;
            self.layers.push(Layer { id, parent, geo, ..Default::default() });
            li = self.layers.len() - 1;
            (x, y) = (0.0, 0.0);
        }
        let b = snap(x, y);
        let faded = s.op < 1.0;
        let out = &mut self.layers[li];
        if faded {
            out.ops.extend([9, bits(s.op)]);
        }
        let r = s.r.min((b[2] - b[0]) / 2.0).min((b[3] - b[1]) / 2.0);
        let (bg, bc) = (real(s.bg, inh.fg), real(s.bc, inh.fg));
        let round = s.rr.or((s.sq > 0).then(|| {
            let (l, rt) = (if s.sq & 2 > 0 { 0.0 } else { r }, if s.sq & 1 > 0 { 0.0 } else { r });
            [l, rt, rt, l]
        }));
        if s.shadow > 0 {
            out.ops.extend([10, bits(b[0]), bits(b[1]), bits(b[2]), bits(b[3]), bits(r), s.shadow as i32]);
        }
        if let Some(c) = s.ring {
            let k = 4.0 * d;
            out.ops.extend([1, bits(b[0] - k), bits(b[1] - k), bits(b[2] + k), bits(b[3] + k), bits(r + k), c as i32]);
        }
        if let Some(q) = round.filter(|_| bg >> 24 > 0) {
            out.ops.extend([11, bits(b[0]), bits(b[1]), bits(b[2]), bits(b[3]), bits(q[0]), bits(q[1]), bits(q[2]), bits(q[3]), 0, bg as i32]);
        } else if bg >> 24 > 0 {
            out.ops.extend([1, bits(b[0]), bits(b[1]), bits(b[2]), bits(b[3]), bits(r), bg as i32]);
        }
        let bw = s.bw;
        if bw.iter().any(|w| *w > 0.0) && (bc >> 24 > 0 || s.bl.is_some()) {
            if bw.iter().all(|w| *w == bw[0]) && s.bl.is_none() {
                let k = bw[0] / 2.0;
                let dash = if s.dashed { 1 } else { 0 };
                if let Some(q) = round {
                    let q = q.map(|v| bits((v - k).max(0.0)));
                    out.ops.extend([11, bits(b[0] + k), bits(b[1] + k), bits(b[2] - k), bits(b[3] - k), q[0], q[1], q[2], q[3], bits(bw[0]), bc as i32]);
                } else {
                out.ops.extend([2, bits(b[0] + k), bits(b[1] + k), bits(b[2] - k), bits(b[3] - k), bits((r - k).max(0.0)), bits(bw[0]), bc as i32, dash]);
                }
            } else {
                let sides = [
                    (bw[0], [b[0], b[1], b[2], b[1] + bw[0]], bc),
                    (bw[1], [b[2] - bw[1], b[1], b[2], b[3]], bc),
                    (bw[2], [b[0], b[3] - bw[2], b[2], b[3]], bc),
                    (bw[3], [b[0], b[1], b[0] + bw[3], b[3]], real(s.bl.unwrap_or(s.bc), inh.fg)),
                ];
                for (w, q, c) in sides {
                    if w > 0.0 {
                        out.ops.extend([1, bits(q[0]), bits(q[1]), bits(q[2]), bits(q[3]), 0, c as i32]);
                    }
                }
            }
        }
        if n.tap.is_some() || n.hold.is_some() {
            out.hits.push(Hit { r: b, tap: n.tap.clone(), hold: n.hold.clone(), keep: n.keep });
        }
        if !n.label.is_empty() {
            out.says.push((b.map(|v| v as i32), n.label.to_string(), n.tap.is_some()));
        }
        let clip = s.t.overflow.x == Overflow::Hidden && !scroll && n.kids.len() + matches!(n.kind, Kind::Img(_)) as usize > 0 && s.clamp == 0;
        if clip {
            out.ops.extend([7, bits(b[0]), bits(b[1]), bits(b[2]), bits(b[3]), bits(r)]);
        }
        let (px, py) = (x + l.border.left + l.padding.left, y + l.border.top + l.padding.top);
        let pw = w - l.border.left - l.border.right - l.padding.left - l.padding.right;
        let ph = h - l.border.top - l.border.bottom - l.padding.top - l.padding.bottom;
        match &n.kind {
            Kind::Icon(name, z) => {
                let i = ICONS.iter().position(|i| i.0 == *name).unwrap_or(0) as i32;
                out.ops.extend([3, i, bits(x), bits(y), bits(z * d), inh.fg as i32, bits(s.rot), s.spin as i32, bits(s.sw)]);
            }
            Kind::Img(u) if u.starts_with("sticker:") => {
                let z = (w.min(h)) / 120.0;
                for (i, k) in crate::icons::STICKERS.iter().enumerate().filter(|k| k.1.0 == &u[8..]) {
                    out.ops.extend([12, 1000 + i as i32, bits(x + (w - 120.0 * z) / 2.0), bits(y + (h - 120.0 * z) / 2.0), bits(z), k.1 as i32, k.2 as i32, bits(k.3)]);
                }
            }
            Kind::Img(u) => {
                out.strs.push(u.clone());
                out.ops.extend([4, out.strs.len() as i32 - 1, bits(b[0]), bits(b[1]), bits(b[2]), bits(b[3]), bits(r), s.cover as i32]);
            }
            Kind::Video(u) => out.videos.push((u.clone(), b.map(|v| v as i32), r)),
            Kind::Field(f) => {
                let hint = color(&self.e, if n.cls.contains("placeholder:text-faint") { "faint" } else { "mute" }, 0).unwrap();
                out.fields.push((f.clone(), [px, py, pw, ph, inh.fs * d, inh.ls / inh.fs, f32::from_bits(inh.fg), f32::from_bits(hint), inh.line() * d]));
            }
            Kind::Text(_) => {
                let full = self.para(ix, pw);
                let cut = s.clamp > 0 && (full.lines.len() > s.clamp as usize || full.w > pw + 0.5);
                let p = if cut { self.cut(ix, pw, s.clamp as usize) } else { full };
                let it = &self.items[ix];
                let out = &mut self.layers[li];
                out.strs.push(p.s.clone());
                let si = out.strs.len() as i32 - 1;
                let lh = inh.line() * d;
                // words that are their own flex box sit where flex would put them
                let flex = s.t.display == Display::Flex;
                let al = if flex && s.t.justify_content == JustifyContent::CENTER { 1 } else { inh.al };
                let mut top = py + if flex && s.t.align_items == AlignItems::CENTER { (ph - p.lines.len() as f32 * lh) / 2.0 } else { 0.0 };
                let mut said = false;
                for ln in &p.lines {
                    let big = ln.segs.iter().map(|g| it.runs[g.run].0.fs).fold(0.0, f32::max).max(inh.fs) * d;
                    let base = (top + baseline(big, lh)).round();
                    if s.disc {
                        let a = rise(big).0 as i32;
                        let (z, x, y) = (((a * 2 / 3 + 1) / 2) as f32, px - 7.0 * d, base - a as f32 + (3 * (a - a * 2 / 3) / 2) as f32);
                        out.ops.extend([1, bits(x - z), bits(y), bits(x), bits(y + z), bits(z / 2.0), inh.fg as i32]);
                        break;
                    }
                    let x0 = px + match al { 1 => (pw - ln.w) / 2.0, 2 => pw - ln.w, _ => 0.0 };
                    for g in &ln.segs {
                        let r = &it.runs[g.run].0;
                        let tap = if let Kind::Text(rs) = &n.kind { rs[g.run].tap.clone() } else { None };
                        out.ops.extend([5, si, g.a, g.b, bits(x0 + g.x), bits(base), bits(r.fs * d), bits(r.ls / r.fs), r.face(), r.fg as i32, bits(s.rot)]);
                        if r.ul {
                            let th = (0.1 * r.fs * d).floor().max(1.0);
                            let y = (base + if r.ul_off > 0.0 { r.ul_off * d } else { (0.05 * r.fs * d).ceil() }).round();
                            out.ops.extend([6, bits(x0 + g.x), bits(y), bits(x0 + g.x + g.w), bits(y + th), r.ul_c.unwrap_or(r.fg) as i32, si, g.a, g.b, bits(base), bits(r.fs * d), bits(r.ls / r.fs), r.face()]);
                        }
                        if let Some(tap) = tap {
                            // a finger is wider than a line of text
                            let e = 6.0 * d;
                            out.hits.push(Hit { r: [x0 + g.x - e, top - e, x0 + g.x + g.w + e, top + lh + e], tap: Some(tap), hold: None, keep: false });
                            said = true;
                        }
                    }
                    top += lh;
                }
                if n.label.is_empty() && !p.s.is_empty() {
                    out.says.push((b.map(|v| v as i32), p.s.clone(), said || inh.btn));
                }
            }
            Kind::Box => {}
        }
        let kids = self.tree.children(id).unwrap();
        if scroll && !kids.is_empty() {
            let id = self.id(li, n);
            let o = l.scrollable_overflow_rect;
            let r = [x + l.border.left, y + l.border.top, x + w - l.border.right, y + h - l.border.bottom].map(|v| v.round() as i32);
            let axis = if s.t.overflow.y == Overflow::Scroll { 1 } else { 2 };
            let (cw, ch) = ((o.right() - l.border.left).round() as i32, (o.bottom() - l.border.top).round() as i32);
            let geo = [r[0], r[1], r[2] - r[0], r[3] - r[1], cw.max(r[2] - r[0]), ch.max(r[3] - r[1]), axis, 0, n.end];
            let parent = self.layers[li].id;
            self.layers.push(Layer { id, parent, geo, ..Default::default() });
            let k = self.layers.len() - 1;
            for c in kids {
                self.paint(c, Point { x: -l.border.left, y: -l.border.top }, k);
            }
        } else {
            for c in kids {
                self.paint(c, Point { x, y }, li);
            }
        }
        let out = &mut self.layers[li];
        if clip {
            out.ops.push(8);
        }
        if faded {
            out.ops.push(8);
        }
    }

    fn id(&self, li: usize, n: &Node) -> i32 {
        if n.key != 0 {
            return n.key as i32 | 1;
        }
        hash(&(self.layers[li].id, self.layers.iter().filter(|l| l.parent == self.layers[li].id).count())) as i32 | 1
    }

    fn para(&mut self, ix: usize, w: f32) -> Rc<Para> {
        wrap(&self.items[ix], Some(w), self.e.d, self.c, self.j)
    }

    /// the first `max` lines, ending in …
    fn cut(&mut self, ix: usize, w: f32, max: usize) -> Rc<Para> {
        if let Some(p) = &self.items[ix].clip {
            return p.clone();
        }
        let it = &self.items[ix];
        let full = wrap(it, if it.inh.ws == 1 { None } else { Some(w) }, self.e.d, self.c, self.j);
        let u: Vec<u16> = full.s.encode_utf16().collect();
        let end = full.lines[..max.min(full.lines.len())].last().and_then(|l| l.segs.last()).map_or(0, |g| g.b as usize);
        let fits = |n: usize| {
            let mut s = String::from_utf16_lossy(&u[..n]);
            if it.inh.ws != 1 {
                s.truncate(s.trim_end().len()); // a one-line cut keeps its space, as chrome does
            }
            s.push('…');
            let mut left = s.clone();
            let mut runs = vec![];
            for (i, t) in &it.runs {
                let k = t.len().min(left.len());
                let k = (0..=k).rev().find(|k| left.is_char_boundary(*k)).unwrap();
                let rest = left.split_off(k);
                runs.push((*i, std::mem::replace(&mut left, rest)));
            }
            if let Some(l) = runs.last_mut() {
                l.1.push_str(&left);
            }
            let x = Item { n: it.n, s: it.s.clone(), inh: it.inh, runs, para: None, clip: None };
            wrap(&x, if it.inh.ws == 1 { None } else { Some(w) }, self.e.d, self.c, self.j)
        };
        let (mut lo, mut hi) = (0, end);
        while lo < hi {
            let m = (lo + hi).div_ceil(2);
            let p = fits(m);
            if p.lines.len() <= max && p.w <= w + 0.5 { lo = m } else { hi = m - 1 }
        }
        let p = fits(lo);
        self.items[ix].clip = Some(p.clone());
        p
    }
}

fn has(n: &Node, key: &str) -> bool {
    matches!(&n.kind, Kind::Field(f) if f.key == key) || n.kids.iter().any(|k| has(k, key))
}

/// where chrome puts the foot of the letters inside a line, for Space Grotesk
fn baseline(fs: f32, lh: f32) -> f32 {
    let (a, d) = rise(fs);
    ((lh - (a + d)) / 2.0).floor() + a
}
/// how far letters reach above and below their foot
fn rise(fs: f32) -> (f32, f32) {
    let (a, d) = ((0.984 * fs).round(), (0.292 * fs).round());
    if d < 0.292 * fs { (a - 1.0, d + 1.0) } else { (a, d) } // it borrows a dot from above rather than clip a tail
}

/// many spaces become one, as on a web page
fn squash(s: &str, ws: u8, bol: &mut bool) -> String {
    if ws == 2 {
        return s.replace('\r', "");
    }
    let mut o = String::with_capacity(s.len());
    for c in s.chars() {
        let sp = c == ' ' || c == '\t' || c == '\r' || (c == '\n' && ws != 3);
        if c == '\n' && ws == 3 {
            while o.ends_with(' ') {
                o.pop();
            }
            o.push('\n');
            *bol = true;
        } else if !sp {
            o.push(c);
            *bol = false;
        } else if !*bol {
            o.push(' ');
            *bol = true;
        }
    }
    o
}

/// breaks the words into lines the way chrome does; no width means only where the text itself asks
fn wrap(it: &Item, w: Option<f32>, d: f32, c: &RefCell<Cache>, j: &dyn Wrap) -> Rc<Para> {
    let mut spec = vec![];
    let mut s = String::new();
    let mut end = 0;
    for (i, t) in &it.runs {
        s.push_str(t);
        end += t.encode_utf16().count();
        spec.extend([end as f32, i.fs * d, i.ls / i.fs, f32::from_bits(i.face() as u32)]);
    }
    let mut h = DefaultHasher::new();
    s.hash(&mut h);
    spec.iter().for_each(|v| v.to_bits().hash(&mut h));
    w.map(f32::to_bits).hash(&mut h);
    let k = h.finish();
    if let Some(p) = c.borrow().para.get(&k) {
        return p.clone();
    }
    let one = w.map(|_| wrap(it, None, d, c, j));
    let p = match &one {
        Some(p) if p.w <= w.unwrap() + 0.5 => p.clone(),
        _ => {
            let u: Vec<u16> = s.encode_utf16().collect();
            let rule = one.as_ref().map_or_else(|| if s.is_empty() { vec![] } else { j.rule(&s, &spec) }, |p| p.rule.clone());
            Rc::new(lay(s, &u, &spec, rule, w.unwrap_or(1e7).max(1.0) + 0.5, matches!(it.n.kind, Kind::Field(_))))
        }
    };
    c.borrow_mut().para.insert(k, p.clone());
    p
}

fn lay(s: String, u: &[u16], spec: &[f32], rule: Vec<f32>, room: f32, typed: bool) -> Para {
    let mut p = Para { s, lines: vec![], w: 0.0, min: 0.0, rule };
    let n = u.len().min(p.rule.len());
    let mut look = Vec::with_capacity(n);
    for (r, q) in spec.chunks_exact(4).enumerate() {
        look.resize(n.min(q[0] as usize), r);
    }
    let same = |i: usize, k: usize| spec[look[i] * 4 + 1..][..3] == spec[look[k] * 4 + 1..][..3];
    // how much closer the next letter sits; the phone's own text box doesn't do this
    let tight = |i: usize| match i + 1 < n && !typed && same(i, i + 1) && spec[look[i] * 4 + 3].to_bits() >> 16 & 1 == 0 {
        true => snug(u[i], u[i + 1]) * spec[look[i] * 4 + 1],
        _ => 0.0,
    };
    let wide = |i: usize| {
        let w = if p.rule[i] < 0.0 { -1.0 - p.rule[i] } else { p.rule[i] };
        let q = &spec[look[i] * 4 + 1..];
        if w > 0.0 { w + q[0] * q[1] - tight(i) } else { 0.0 } // the rest of a joined-up letter
    };
    let (mut cuts, mut from, mut ok, mut x, mut word) = (vec![], 0, 0, 0.0, 0.0f32);
    for i in 0..n {
        if u[i] == 10 {
            cuts.push((from, i));
            (from, ok, x, word) = (i + 1, i + 1, 0.0, 0.0);
            continue;
        }
        if i > from && (if u[i] | u[i - 1] < 128 { may(if i > 1 { u[i - 2] } else { 0 }, u[i - 1], u[i]) } else { p.rule[i] < 0.0 }) {
            (ok, word) = (i, 0.0);
        }
        let w = wide(i);
        while u[i] != 32 && x + w > room && i > from && (ok > from || w > 0.0) {
            let at = if ok > from { ok } else { i }; // a word too long for the line breaks anywhere
            cuts.push((from, at));
            (from, ok) = (at, at);
            x = (at..i).map(wide).sum();
        }
        x += w;
        if u[i] != 32 {
            word += w;
            p.min = p.min.max(word);
        }
    }
    if n > 0 {
        cuts.push((from, n));
    }
    for &(a, mut b) in &cuts {
        while cuts.len() > 1 && b > a && u[b - 1] == 32 {
            b -= 1;
        }
        let (mut segs, mut x): (Vec<Seg>, f32) = (vec![], 0.0);
        for i in a..b {
            match segs.last_mut() {
                Some(g) if g.run == look[i] && tight(i - 1) == 0.0 => (g.b, g.w) = (i as i32 + 1, g.w + wide(i)),
                _ => segs.push(Seg { run: look[i], a: i as i32, b: i as i32 + 1, x, w: wide(i) }),
            }
            x += wide(i);
        }
        p.w = p.w.max(x);
        p.lines.push(Line { segs, w: x });
    }
    p
}

/// chrome's own rule for plain letters: may a line end between `a` and `b`?
fn may(before: u16, a: u16, b: u16) -> bool {
    let (p, a, b) = (before as u8 as char, a as u8 as char, b as u8 as char);
    match (a, b) {
        (_, ' ') => false,
        (' ', _) => true,
        ('-', '0'..='9') => p.is_ascii_alphanumeric(),
        ('-', _) => !"!$),./:;?]}".contains(b),
        ('?', _) => !"!\"'),./:;?]}".contains(b),
        (_, '(' | '<' | '[' | '{') => "!\"#%&)*+,.:;=>\\]|}~".contains(a),
        _ => false,
    }
}

/// Space Grotesk pulls some letters closer to a space; Android measures word by word and misses it
fn snug(a: u16, b: u16) -> f32 {
    let (c, after) = match (a, b) {
        (32, c) => (c, true),
        (c, 32) => (c, false),
        _ => return 0.0,
    };
    match char::from_u32(c as u32).unwrap_or(' ') {
        ',' | '.' | '…' => 0.033,
        '-' | '–' | '—' => 0.029,
        'T' => 0.026,
        'L' if !after => 0.026,
        'A' | 'V' | 'Y' => 0.013,
        'W' => 0.007,
        _ => 0.0,
    }
}

fn measure(it: &mut Item, known: Size<Option<f32>>, avail: Size<AvailableSpace>, d: f32, c: &RefCell<Cache>, j: &dyn Wrap) -> (Size<f32>, Option<f32>) {
    let lh = it.inh.line() * d;
    let base = baseline(it.inh.fs * d, lh);
    // a width already settled counts the padding; the room left does not
    let set = known.width.map(|w| if let AvailableSpace::Definite(a) = avail.width { w.min(a.max(0.0)) } else { w });
    match &it.n.kind {
        Kind::Text(_) => {
            let one = it.para.get_or_insert_with(|| wrap(&Item { n: it.n, s: it.s.clone(), inh: it.inh, runs: it.runs.clone(), para: None, clip: None }, None, d, c, j)).clone();
            let up = |w: f32| (w * 64.0).ceil() / 64.0;
            let w = set.unwrap_or_else(|| match avail.width {
                AvailableSpace::MaxContent => up(one.w),
                AvailableSpace::MinContent if it.inh.ws == 1 => if it.s.clamp > 0 { 0.0 } else { up(one.w) },
                // long words may break anywhere, so a box can shrink to one letter
                AvailableSpace::MinContent if !it.inh.words => up(one.w).min(it.inh.fs * d),
                AvailableSpace::MinContent => up(one.min),
                AvailableSpace::Definite(a) => up(one.w).min(a.max(0.0)),
            });
            let n = if one.w <= w + 0.5 || it.inh.ws == 1 { one.lines.len() } else { wrap(it, Some(w), d, c, j).lines.len() };
            let n = if it.s.clamp > 0 { n.min(it.s.clamp as usize) } else { n };
            (Size { width: w, height: known.height.unwrap_or(n as f32 * lh) }, (n > 0).then_some(base))
        }
        Kind::Field(f) => {
            let w = set.unwrap_or(match avail.width {
                AvailableSpace::Definite(w) => w,
                AvailableSpace::MinContent => 0.0,
                AvailableSpace::MaxContent => 180.0 * d,
            });
            let n = if !f.lines || f.value.is_empty() { 1 } else { wrap(it, Some(w), d, c, j).lines.len().max(1) };
            let n = if f.rows > 0 { f.rows as usize } else { n };
            (Size { width: w, height: known.height.unwrap_or((n as f32 * lh).round()) }, Some(base))
        }
        _ => (Size { width: known.width.unwrap_or(0.0), height: known.height.unwrap_or(0.0) }, None),
    }
}

impl Clone for Run {
    fn clone(&self) -> Run {
        Run { s: self.s.clone(), cls: self.cls.clone(), tap: self.tap.clone() }
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    struct Ten;
    impl Wrap for Ten {
        fn rule(&self, s: &str, _: &[f32]) -> Vec<f32> {
            vec![10.0; s.encode_utf16().count()]
        }
    }
    /// four words of 40 in a box of 100: two fit on a line, but one when 20 of it is padding
    #[test]
    fn padded_text_gets_all_its_lines() {
        let e = Env { d: 1.0, w: 100.0, h: 500.0, safe: [0.0; 4], light: false };
        let c = RefCell::new(Cache::default());
        for text in [t("px-2.5 text-[10px]", "aaaa bbbb cccc dddd"), t("text-[10px]", "aaaa bbbb cccc dddd")] {
            let padded = text.cls.contains("px-");
            let root = div("flex flex-col gap-0 w-full", [text, div("h-16 w-16 shrink-0", []).tap(|_| {})]);
            let l = Ui::show(e, &c, &Ten, &root, "");
            assert_eq!(l[0].hits[0].r[1], if padded { 60.0 } else { 30.0 });
        }
    }
}

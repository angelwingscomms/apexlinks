//! Reads the same style words the site uses ("flex gap-2 text-mute") into sizes and colours.
//! Lengths come out in real screen pixels, so layout snaps the way Chrome's does.
use taffy::prelude::*;
use taffy::geometry::Point;
use taffy::style::{AlignItems, AlignSelf, FlexWrap, JustifyContent, Overflow, Position};

/// what every style word is measured against
#[derive(Clone, Copy, PartialEq)]
pub struct Env {
    pub d: f32,        // real pixels per css pixel
    pub w: f32,        // window, css pixels
    pub h: f32,
    pub safe: [f32; 4], // top right bottom left, css pixels
    pub light: bool,
}

#[derive(Clone)]
pub struct Sty {
    pub t: taffy::Style,
    pub bg: u32,
    pub bc: u32,
    pub bl: Option<u32>, // left border colour, when it has its own
    pub bw: [f32; 4],
    pub dashed: bool,
    pub r: f32,
    pub rr: Option<[f32; 4]>, // corners that differ: top left, top right, bottom right, bottom left
    pub disc: bool, // a list's dot
    pub sq: u8, // 1 square on the right, 2 on the left
    pub it: Option<bool>,
    pub fg: Option<u32>,
    pub fs: Option<f32>,
    pub fw: Option<u32>,
    pub ls: Option<f32>, // em
    pub lh: Option<f32>, // times the text size
    pub al: Option<u8>, // 0 left, 1 centre, 2 right
    pub ws: Option<u8>, // 0 normal, 1 nowrap, 2 keep everything, 3 keep line breaks
    pub ul: Option<bool>,
    pub ul_off: Option<f32>,
    pub ul_c: Option<u32>,
    pub mono: Option<bool>,
    pub tnum: Option<bool>,
    pub words: Option<bool>, // break only between words
    pub clamp: u8,
    pub op: f32,
    pub shadow: u8,
    pub rot: f32,
    pub sw: f32, // how thick an icon's lines are, on its 24 grid
    pub spin: bool,
    pub cover: bool,
    pub inline: bool,
    pub space: f32,
    pub layer: bool,
    pub fog: bool,
    pub anim: u8,
    pub ring: Option<u32>,
    pub shift: (f32, f32), // translate, as a share of its own size
}

pub const DARK: [u32; 15] = [
    0xff0b0b0c, 0xff111113, 0x06ece7dd, 0xff151517, 0xffece7dd, 0xffb8b2a6, 0xff938d81, 0xff6f6a60,
    0xff4f76d6, 0x294f76d6, 0xfffff8f7, 0xffe2674c, 0xff3974d8, 0x1aece7dd, 0x2eece7dd,
];
pub const LIGHT: [u32; 15] = [
    0xfff5f2ec, 0xffece8e0, 0x0716140f, 0xfffffdf9, 0xff16140f, 0xff48443b, 0xff6b665c, 0xff7d776b,
    0xff2b4a9e, 0x1a2b4a9e, 0xfffff8f7, 0xffc0462a, 0xff3974d8, 0x1f16140f, 0x3816140f,
];
const NAMES: [&str; 15] = [
    "ground", "ground-2", "panel", "panel-solid", "ink", "ink-soft", "mute", "faint", "accent",
    "accent-soft", "accent-ink", "danger", "tod-blue", "line", "line-2",
];

/// "current" is only known once the words' own colour is
pub fn real(c: u32, ink: u32) -> u32 {
    if c >> 8 == 0xc000 { (ink & 0xffffff) | (((ink >> 24) * (c & 255) / 255) << 24) } else { c }
}

pub fn color(e: &Env, s: &str, cur: u32) -> Option<u32> {
    let (name, a) = match s.rsplit_once('/') {
        Some((n, a)) => (n, a.parse::<f32>().ok()? / 100.0),
        None => (s, 1.0),
    };
    let c = match name {
        "transparent" => 0,
        "current" => return Some(if cur == 0 { 0xc00000 | (a * 255.0).round() as u32 } else { (cur & 0xffffff) | (((cur >> 24) as f32 * a).round() as u32) << 24 }),
        "white" => 0xffffffff,
        "black" => 0xff000000,
        "red-400" => 0xffff6467,
        "emerald-500" => 0xff00bc7d,
        "emerald-400" => 0xff00d492,
        n if n.starts_with("[#") => 0xff000000 | u32::from_str_radix(&n[2..n.len() - 1], 16).ok()?,
        n => (if e.light { LIGHT } else { DARK })[NAMES.iter().position(|x| *x == n)?],
    };
    Some((c & 0xffffff) | ((((c >> 24) as f32 * a).round() as u32) << 24))
}

/// classes the site defines in app.css, spelled as the words they are made of
fn comp(c: &str) -> Option<&'static str> {
    Some(match c {
        "wrap" => "mx-auto w-full max-w-[900px] px-5 max-sm:px-3.5",
        "eyebrow" => "text-[12px] font-medium text-mute",
        "display" => "font-normal leading-[1] tracking-[-0.02em]",
        "h1" => "text-[clamp(24px,3.6vw,34px)] font-normal leading-[1] tracking-[-0.02em]",
        "btn" => "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-line-2 px-3.5 py-2 text-[12.5px] text-ink words max-sm:min-h-11",
        "btn-ghost" => "border-transparent",
        "btn-amber" => "border-accent bg-accent font-medium text-accent-ink",
        "btn-icon" => "h-[34px] w-[34px] px-0 py-0 max-sm:h-11 max-sm:min-h-11 max-sm:w-11",
        "ctl" => "flex h-[52px] w-[52px] items-center justify-center rounded-full border border-line-2 bg-white/10 text-ink",
        "ctl-off" => "border-transparent bg-ink text-ground",
        "ctl-end" => "border-transparent bg-danger text-white",
        "card" => "rounded-[14px] border border-line bg-panel p-3.5",
        "person" => "flex w-full flex-col gap-1 text-left",
        "field" => "w-full rounded-[10px] border border-line bg-panel-solid px-3 py-2 text-ink focus:border-accent",
        "filters" => "max-sm:grid max-sm:grid-cols-2 max-sm:gap-2",
        // home and lists
        "shelf" => "flex items-baseline justify-between mb-3 text-[13px] text-mute",
        "chip" => "inline-flex items-center gap-[6px] min-h-[40px] py-0 px-3.5 rounded-full border border-line-2 text-[13px] text-ink words",
        "seg" => "inline-flex p-[3px] rounded-full bg-panel border border-line",
        "seg-b" => "flex items-center justify-center min-h-[36px] max-sm:min-h-[40px] px-3 rounded-full text-[12.5px] text-ink-soft words",
        "seg-on" => "bg-panel-solid text-ink shadow-xs",
        "thumb" => "flex-none flex items-center justify-center w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] overflow-hidden rounded-[12px] bg-panel text-mute",
        _ => return None,
    })
}

struct Len {
    px: f32,
    pct: f32,
}

/// 4, 3.5, 1/2, px, full, [84px], [18%], [clamp(24px,3.6vw,34px)], [env(safe-area-inset-top)]
fn len(e: &Env, s: &str) -> Option<Len> {
    let px = |v: f32| Some(Len { px: v, pct: 0.0 });
    match s {
        "px" => return px(1.0),
        "full" => return Some(Len { px: 0.0, pct: 1.0 }),
        "screen" => return px(e.h),
        _ => {}
    }
    if let Some(x) = s.strip_prefix('[') {
        return expr(e, x.strip_suffix(']')?);
    }
    if let Some((a, b)) = s.split_once('/') {
        return Some(Len { px: 0.0, pct: a.parse::<f32>().ok()? / b.parse::<f32>().ok()? });
    }
    px(s.parse::<f32>().ok()? * 4.0)
}

fn args(s: &str) -> Vec<&str> {
    let (mut v, mut depth, mut at) = (vec![], 0, 0);
    for (i, c) in s.char_indices() {
        match c {
            '(' => depth += 1,
            ')' => depth -= 1,
            ',' if depth == 0 => {
                v.push(&s[at..i]);
                at = i + 1;
            }
            _ => {}
        }
    }
    v.push(&s[at..]);
    v
}

fn expr(e: &Env, s: &str) -> Option<Len> {
    let px = |v: f32| Some(Len { px: v, pct: 0.0 });
    for f in ["clamp(", "min(", "max(", "calc(", "env("] {
        let Some(x) = s.strip_prefix(f) else { continue };
        let x = x.strip_suffix(')')?;
        if f == "env(" {
            let i = ["top", "right", "bottom", "left"].iter().position(|k| x.ends_with(k))?;
            return px(e.safe[i]);
        }
        if f == "calc(" {
            // one plus or minus is all the site ever writes
            let i = x.rfind(['+', '-']).filter(|i| *i > 0 && !x[*i..].contains(')'))
                .or_else(|| x.find(")+").map(|i| i + 1)).or_else(|| x.find("+env(")).or_else(|| x.find('+'))?;
            let (a, b) = (expr(e, &x[..i])?, expr(e, &x[i + 1..])?);
            let k = if x.as_bytes()[i] == b'+' { 1.0 } else { -1.0 };
            return Some(Len { px: a.px + k * b.px, pct: a.pct + k * b.pct });
        }
        let v: Vec<Len> = args(x).into_iter().map(|a| expr(e, a.trim())).collect::<Option<_>>()?;
        // clamp(52px,18%,104px): a share of the parent, which a phone's width stands in for
        let n: Vec<f32> = v.iter().map(|l| l.px + l.pct * e.w).collect();
        return px(match f {
            "clamp(" => n[1].min(n[2]).max(n[0]),
            "min(" => n.iter().copied().fold(f32::MAX, f32::min),
            _ => n.iter().copied().fold(f32::MIN, f32::max),
        });
    }
    let i = s.find(|c: char| !(c.is_ascii_digit() || c == '.' || c == '-')).unwrap_or(s.len());
    let v: f32 = s[..i].parse().ok()?;
    Some(match &s[i..] {
        "px" | "" => Len { px: v, pct: 0.0 },
        "%" => Len { px: 0.0, pct: v / 100.0 },
        "vw" => Len { px: v * e.w / 100.0, pct: 0.0 },
        "vh" | "dvh" => Len { px: v * (e.h - e.safe[0] - e.safe[2]) / 100.0, pct: 0.0 },
        "em" | "rem" => Len { px: v * 16.0, pct: 0.0 },
        "ch" => Len { px: v, pct: -1.0 }, // needs the font size, see max-w
        _ => return None,
    })
}

const SIZES: [(&str, f32); 9] = [
    ("xs", 320.0), ("sm", 384.0), ("md", 448.0), ("lg", 512.0), ("xl", 576.0), ("2xl", 672.0),
    ("3xl", 768.0), ("4xl", 896.0), ("5xl", 1024.0),
];

impl Sty {
    pub fn new() -> Sty {
        Sty {
            t: taffy::Style { display: Display::Block, ..Default::default() },
            bg: 0, bc: 0, bl: None, bw: [0.0; 4], dashed: false, r: 0.0, rr: None, disc: false, sq: 0, it: None, fg: None, fs: None, fw: None, ls: None,
            lh: None, al: None, ws: None, ul: None, ul_off: None, ul_c: None, mono: None, tnum: None,
            words: None, clamp: 0, op: 1.0, shadow: 0, rot: 0.0, sw: 2.0, spin: false, cover: false,
            inline: false, space: 0.0, fog: false,
            layer: false, anim: 0, ring: None, shift: (0.0, 0.0),
        }
    }

    /// `on` holds the states that are true right now: "focus", "disabled"
    pub fn parse(e: &Env, cls: &str, on: &[&str]) -> Sty {
        let mut s = Sty::new();
        s.bc = color(e, "ink", 0).unwrap();
        for c in cls.split_ascii_whitespace() {
            if let Some(x) = comp(c) {
                x.split(' ').for_each(|w| s.word(e, w, on));
            }
        }
        for c in cls.split_ascii_whitespace().filter(|c| !c.starts_with('!')) {
            s.word(e, c, on);
        }
        for c in cls.split_ascii_whitespace().filter_map(|c| c.strip_prefix('!')) {
            s.word(e, c, on);
        }
        s
    }

    fn word(&mut self, e: &Env, mut c: &str, on: &[&str]) {
        while !c.starts_with('[') {
            let Some((v, rest)) = c.split_once(':') else { break };
            let ok = match v {
                "sm" => e.w >= 640.0,
                "md" => e.w >= 768.0,
                "lg" => e.w >= 1024.0,
                "max-sm" => e.w < 640.0,
                "max-[359px]" => e.w <= 359.0,
                "light" => e.light,
                _ => on.contains(&v),
            };
            if !ok {
                return;
            }
            c = rest;
        }
        self.apply(e, c);
    }

    fn apply(&mut self, e: &Env, c: &str) -> Option<()> {
        let d = e.d;
        let t = &mut self.t;
        match c {
            "flex" => t.display = Display::Flex,
            "inline-flex" => (t.display, self.inline) = (Display::Flex, true),
            "inline-block" => (t.display, self.inline) = (Display::Block, true),
            "block" => t.display = Display::Block,
            "grid" => t.display = Display::Grid,
            "hidden" => t.display = Display::None,
            "flex-col" => t.flex_direction = FlexDirection::Column,
            "flex-row" => t.flex_direction = FlexDirection::Row,
            "flex-row-reverse" => t.flex_direction = FlexDirection::RowReverse,
            "flex-wrap" => t.flex_wrap = FlexWrap::Wrap,
            "flex-1" => (t.flex_grow, t.flex_shrink, t.flex_basis) = (1.0, 1.0, Dimension::percent(0.0)),
            "flex-none" => (t.flex_grow, t.flex_shrink) = (0.0, 0.0),
            "grow" => t.flex_grow = 1.0,
            "shrink-0" => t.flex_shrink = 0.0,
            "shrink" => t.flex_shrink = 1.0,
            "items-center" => t.align_items = AlignItems::CENTER,
            "items-start" => t.align_items = AlignItems::START,
            "items-end" => t.align_items = AlignItems::END,
            "items-baseline" => t.align_items = AlignItems::BASELINE,
            "items-stretch" => t.align_items = AlignItems::STRETCH,
            "self-start" => t.align_self = Some(AlignSelf::START),
            "self-end" => t.align_self = Some(AlignSelf::END),
            "self-center" => t.align_self = Some(AlignSelf::CENTER),
            "justify-center" => t.justify_content = JustifyContent::CENTER,
            "justify-between" => t.justify_content = JustifyContent::SPACE_BETWEEN,
            "justify-end" => t.justify_content = JustifyContent::END,
            "justify-start" => t.justify_content = JustifyContent::START,
            "relative" => t.position = Position::Relative,
            "absolute" | "fixed" => t.position = Position::Absolute,
            "overflow-hidden" => t.overflow = Point { x: Overflow::Hidden, y: Overflow::Hidden },
            "overflow-y-auto" | "overflow-auto" => t.overflow = Point { x: Overflow::Hidden, y: Overflow::Scroll },
            "overflow-x-auto" => t.overflow = Point { x: Overflow::Scroll, y: Overflow::Hidden },
            "aspect-square" => t.aspect_ratio = Some(1.0),
            "aspect-video" => t.aspect_ratio = Some(16.0 / 9.0),
            "border" => self.edge(d, 0b1111, 1.0),
            "border-0" | "border-none" => self.edge(d, 0b1111, 0.0),
            "border-t" => self.edge(d, 1, 1.0),
            "border-r" => self.edge(d, 2, 1.0),
            "border-b" => self.edge(d, 4, 1.0),
            "border-l" => self.edge(d, 8, 1.0),
            "border-l-2" => self.edge(d, 8, 2.0),
            "border-dashed" => self.dashed = true,
            "rounded-full" => self.r = 9999.0 * d,
            "rounded-lg" => self.r = 8.0 * d,
            "rounded-xl" => self.r = 12.0 * d,
            "rounded-none" => self.r = 0.0,
            "rounded-r-none" => self.sq |= 1,
            "rounded-l-none" => self.sq |= 2,
            "italic" => self.it = Some(true),
            "place-items-center" => (t.align_items, t.justify_items) = (AlignItems::CENTER, AlignItems::CENTER),
            "text-left" => self.al = Some(0),
            "text-center" => self.al = Some(1),
            "text-right" => self.al = Some(2),
            "font-normal" => self.fw = Some(400),
            "font-medium" => self.fw = Some(500),
            "font-semibold" => self.fw = Some(600),
            "font-bold" => self.fw = Some(700),
            "font-mono" => self.mono = Some(true),
            "tabular-nums" => self.tnum = Some(true),
            "underline" => self.ul = Some(true),
            "no-underline" => self.ul = Some(false),
            "disc" => self.disc = true,
            "words" => self.words = Some(true),
            "whitespace-nowrap" => self.ws = Some(1),
            "whitespace-pre-wrap" => self.ws = Some(2),
            "whitespace-pre-line" => self.ws = Some(3),
            "truncate" => {
                (self.ws, self.clamp) = (Some(1), 1);
                t.overflow = Point { x: Overflow::Hidden, y: Overflow::Hidden };
            }
            "leading-none" => self.lh = Some(1.0),
            "leading-tight" => self.lh = Some(1.25),
            "leading-snug" => self.lh = Some(1.375),
            "leading-relaxed" => self.lh = Some(1.625),
            "text-xs" => self.text(12.0, 16.0),
            "text-sm" => self.text(14.0, 20.0),
            "text-base" => self.text(16.0, 24.0),
            "text-lg" => self.text(18.0, 28.0),
            "text-xl" => self.text(20.0, 28.0),
            "text-2xl" => self.text(24.0, 32.0),
            "shadow-xs" => self.shadow = 1,
            "shadow-lg" => self.shadow = 2,
            "shadow-xl" => self.shadow = 3,
            "shadow-2xl" => self.shadow = 4,
            "object-cover" => self.cover = true,
            "rotate-180" => self.rot = 180.0,
            "spin" | "animate-spin" => self.spin = true,
            "animate-pulse" => self.op = -1.0, // below nothing: it breathes
            "layer" => self.layer = true,
            "backdrop-blur-md" => self.fog = true,
            "anim-modal" => self.anim = 1,
            "anim-drawer" => self.anim = 2,
            "anim-fade" => self.anim = 3,
            "anim-up" => self.anim = 4,
            "-translate-y-1/2" => self.shift.1 = -0.5,
            "-translate-x-1/2" => self.shift.0 = -0.5,
            _ => return self.value(e, c),
        }
        Some(())
    }

    fn text(&mut self, fs: f32, lh: f32) {
        (self.fs, self.lh) = (Some(fs), Some(lh / fs));
    }

    fn edge(&mut self, d: f32, m: u8, w: f32) {
        let w = if w == 0.0 { 0.0 } else { (w * d).floor().max(1.0) };
        for i in 0..4 {
            if m >> i & 1 == 1 {
                self.bw[i] = w;
            }
        }
        let p = LengthPercentage::length;
        self.t.border = Rect { top: p(self.bw[0]), right: p(self.bw[1]), bottom: p(self.bw[2]), left: p(self.bw[3]) };
    }

    fn value(&mut self, e: &Env, c: &str) -> Option<()> {
        let d = e.d;
        let (neg, c) = match c.strip_prefix('-') {
            Some(x) => (-1.0, x),
            None => (1.0, c),
        };
        let at = c.find("-[").or_else(|| c.rfind('-'))?;
        let (mut k, mut v) = (&c[..at], &c[at + 1..]);
        for p in ["bg", "text", "border-l", "border", "decoration", "ring", "max-w", "underline-offset"] {
            if let Some(x) = c.strip_prefix(p).and_then(|x| x.strip_prefix('-')) {
                (k, v) = (p, x);
                break;
            }
        }
        let cur = self.fg.unwrap_or(0);
        match k {
            "bg" => self.bg = color(e, v, cur)?,
            "border-l" => self.bl = Some(color(e, v, cur)?),
            "border" => {
                self.bc = color(e, v, cur)?;
            }
            "decoration" => self.ul_c = Some(color(e, v, cur)?),
            "ring" => self.ring = Some(color(e, v, cur)?),
            "underline-offset" => self.ul_off = Some(v.trim_matches(['[', ']']).trim_end_matches("px").parse().ok()?),
            "text" => match color(e, v, cur) {
                Some(x) => self.fg = Some(x),
                None => self.fs = Some(expr(e, v.trim_matches(['[', ']']))?.px),
            },
            "aspect" => self.t.aspect_ratio = Some(v.trim_matches(['[', ']']).parse().ok()?),
            "leading" => self.lh = Some(v.trim_matches(['[', ']']).parse().ok()?),
            "tracking" => self.ls = Some(v.trim_matches(['[', ']']).trim_end_matches("em").parse().ok()?),
            "stroke" => self.sw = v.trim_matches(['[', ']']).parse().ok()?,
            "opacity" => self.op = v.parse::<f32>().ok()? / 100.0,
            "line-clamp" => self.clamp = v.parse().ok()?,
            "rounded" if v.contains('_') => {
                let q: Vec<f32> = v.trim_matches(['[', ']']).split('_').map(|x| expr(e, x).map_or(0.0, |l| l.px * d)).collect();
                self.rr = q.try_into().ok();
            }
            "rounded" => self.r = len(e, v)?.px * d,
            "space-y" => self.space = len(e, v)?.px * d,
            "grid-cols" => {
                let n: u16 = v.parse().ok()?;
                // tailwind's minmax(0, 1fr)
                let track = minmax(MinTrackSizingFunction::length(0.0), MaxTrackSizingFunction::fr(1.0));
                self.t.grid_template_columns = (0..n).map(|_| GridTemplateComponent::Single(track)).collect();
            }
            _ => {
                let l = if v == "auto" || v == "fit" || k == "max-w" { len(e, v) } else { Some(len(e, v)?) };
                let (px, pct) = l.as_ref().map_or((0.0, 0.0), |l| (l.px * d * neg, l.pct * neg));
                let auto = v == "auto";
                let lp = if pct != 0.0 { LengthPercentage::percent(pct) } else { LengthPercentage::length(px) };
                let lpa = if auto { LengthPercentageAuto::auto() } else if pct != 0.0 { LengthPercentageAuto::percent(pct) } else { LengthPercentageAuto::length(px) };
                let dim = if auto { Dimension::auto() } else if pct != 0.0 { Dimension::percent(pct) } else { Dimension::length(px) };
                let t = &mut self.t;
                match k {
                    "p" => t.padding = Rect { left: lp, right: lp, top: lp, bottom: lp },
                    "px" => (t.padding.left, t.padding.right) = (lp, lp),
                    "py" => (t.padding.top, t.padding.bottom) = (lp, lp),
                    "pt" => t.padding.top = lp,
                    "pr" => t.padding.right = lp,
                    "pb" => t.padding.bottom = lp,
                    "pl" => t.padding.left = lp,
                    "m" => t.margin = Rect { left: lpa, right: lpa, top: lpa, bottom: lpa },
                    "mx" => (t.margin.left, t.margin.right) = (lpa, lpa),
                    "my" => (t.margin.top, t.margin.bottom) = (lpa, lpa),
                    "mt" => t.margin.top = lpa,
                    "mr" => t.margin.right = lpa,
                    "mb" => t.margin.bottom = lpa,
                    "ml" => t.margin.left = lpa,
                    "gap" => t.gap = Size { width: lp, height: lp },
                    "gap-x" => t.gap.width = lp,
                    "gap-y" => t.gap.height = lp,
                    "w" => t.size.width = if v == "fit" { Dimension::fit_content() } else { dim },
                    "h" => t.size.height = dim,
                    "min-w" => t.min_size.width = lpa,
                    "min-h" => t.min_size.height = lpa,
                    "max-h" if v != "none" => t.max_size.height = lpa,
                    "max-w" => {
                        let ch = |n: f32| n * 0.647 * self.fs.unwrap_or(13.5); // the width of "0"
                        let w = SIZES.iter().find(|s| s.0 == v).map(|s| s.1);
                        t.max_size.width = match w {
                            Some(w) => LengthPercentageAuto::length(w * d),
                            None if v == "prose" => LengthPercentageAuto::length(ch(65.0) * d),
                            None if v.ends_with("ch]") => LengthPercentageAuto::length(ch(l?.px) * d),
                            None => lpa,
                        };
                    }
                    "basis" => t.flex_basis = dim,
                    "inset" => t.inset = Rect { left: lpa, right: lpa, top: lpa, bottom: lpa },
                    "inset-x" => (t.inset.left, t.inset.right) = (lpa, lpa),
                    "inset-y" => (t.inset.top, t.inset.bottom) = (lpa, lpa),
                    "top" => t.inset.top = lpa,
                    "right" => t.inset.right = lpa,
                    "bottom" => t.inset.bottom = lpa,
                    "left" => t.inset.left = lpa,
                    _ => return None,
                }
            }
        }
        Some(())
    }
}
#[cfg(test)]
mod test {
    use super::*;
    /// a class word the painter does not know would be dropped without a sound
    #[test]
    fn every_class_is_known() {
        const FREE: &[&str] = &["font-display", "bg-transparent", "outline-none", "uppercase", "italic"];
        let e = Env { d: 1.0, w: 412.0, h: 900.0, safe: [0.0; 4], light: false };
        let mut bad = std::collections::BTreeSet::new();
        for f in std::fs::read_dir("src").unwrap().chain(std::fs::read_dir("src/screens").unwrap()) {
            let f = f.unwrap().path();
            let Ok(all) = std::fs::read_to_string(&f) else { continue };
            for made in ["div(\"", " t(\"", "(t(\"", "[t(\"", "rich(\"", "run(\"", "img(\"", "field(\"", "(b(\""] {
                for (i, _) in all.match_indices(made) {
                    let cls = all[i + made.len()..].split('"').next().unwrap();
                    for c in cls.split_whitespace().filter(|c| !c.contains(['{', '}']) && comp(c).is_none() && !FREE.contains(c)) {
                        let w = c.rsplit_once(':').map_or(c, |x| if c.starts_with('[') || x.0.contains('[') { c } else { x.1 });
                        if Sty::new().apply(&e, w.trim_start_matches('!')).is_none() {
                            bad.insert(format!("{c} in {}", f.display()));
                        }
                    }
                }
            }
        }
        assert!(bad.is_empty(), "{bad:#?}");
    }
}

//! Asking the assistant about a conversation: src/lib/components/AiThread.svelte
use super::talk::Talk;
use super::*;
use crate::app::on;

#[derive(Default)]
pub struct Ask {
    pub open: bool,
    pub q: String,
    said: Vec<Said>,
    busy: bool,
    err: bool,
    bill: Value,
}
#[derive(Default)]
struct Said {
    mine: bool,
    text: String,
    why: String,
    show: bool,
}

pub fn button() -> Node {
    div("btn btn-ghost flex items-center gap-1.5 text-[13px] max-sm:w-11 max-sm:px-0", [icon("sparkles", 15.0, ""), t("max-sm:hidden", "AI")]).label("ask AI about this chat").tap(on(|p: &mut Talk, _| p.ask.open = true))
}
pub fn send(p: &mut Talk, a: &mut App) {
    let q = p.ask.q.trim().to_string();
    if q.is_empty() || p.ask.busy {
        return;
    }
    let k = &mut p.ask;
    (k.busy, k.err, k.bill) = (true, false, Value::Null);
    k.q.clear();
    k.said.push(Said { mine: true, text: q.clone(), ..Default::default() });
    let uid = a.uid();
    let body = json!({ "conv": p.conv(), "question": q });
    net::stream("/api/ai/thread", body, move |a, line| a.with::<Talk>(Some(uid), |p, _| {
        let k = &mut p.ask;
        let Some(line) = line else {
            // the end; no answer at all means it failed
            k.busy = false;
            k.err |= k.said.last().is_none_or(|s| s.mine);
            return;
        };
        let Some(v) = line.strip_prefix("data: ").and_then(|l| serde_json::from_str::<Value>(l).ok()) else { return };
        if s(&v, "type").ends_with("-delta") && k.said.last().is_none_or(|s| s.mine) {
            k.said.push(Said::default());
        }
        let d = s(&v, "delta");
        match s(&v, "type") {
            "text-delta" => k.said.last_mut().unwrap().text.push_str(d),
            "reasoning-delta" => k.said.last_mut().unwrap().why.push_str(d),
            "data-billing" => k.bill = v["data"].clone(),
            "error" => k.err = true,
            _ => {}
        }
    }));
}
pub fn sheet(k: &Ask, name: &str) -> Vec<Node> {
    if !k.open {
        return vec![];
    }
    let naira = |v: &Value| v.as_f64().map_or("—".into(), |v| format!("₦{:.2}", v / 100.0));
    let mut v = vec![];
    if k.said.is_empty() {
        v.push(t("text-[13px] text-faint", "Ask anything about this conversation — the AI has read the whole thread."));
    }
    for (i, m) in k.said.iter().enumerate() {
        let mut b = vec![];
        if !m.why.is_empty() {
            b.push(div("mb-2.5 flex items-center gap-1.5 text-[12px] text-mute", [icon("brain", 13.0, ""), t("", "thoughts"), icon("chevron-down", 13.0, if m.show { "rotate-180" } else { "" })]).tap(on(move |p: &mut Talk, _| p.ask.said[i].show ^= true)));
            if m.show {
                b.push(t("mb-3 border-l-2 border-l-line-2 pl-3 text-[12.5px] italic leading-[1.6] text-ink-soft whitespace-pre-wrap", m.why.clone()));
            }
        }
        b.push(t("", m.text.clone()));
        v.push(div(if m.mine { "max-w-[85%] rounded-[12px] px-4 py-3 text-[13px] leading-[1.5] self-end bg-accent text-accent-ink" } else { "max-w-[85%] rounded-[12px] px-4 py-3 text-[13px] leading-[1.5] self-start border border-line bg-panel-solid" }, b));
    }
    if k.err {
        v.push(t("max-w-[85%] self-start rounded-[12px] border border-line bg-panel-solid px-4 py-3 text-[13px] leading-[1.5]", "(service unavailable — try again)"));
    }
    if k.bill["cost_kobo"].is_number() {
        v.push(div("flex items-center gap-2 text-[12px] text-mute", [t("", format!("balance: {}", naira(&k.bill["balance"]))), t("text-accent", format!("−{}", naira(&k.bill["cost_kobo"])))]));
    } else if k.bill["balance"].is_number() {
        v.push(t("text-[12px] text-mute", format!("balance: {}", naira(&k.bill["balance"]))));
    }
    let off = k.busy || k.q.trim().is_empty();
    crate::app::modal(format!("ask AI about {}", if name.is_empty() { "this thread" } else { name }), true, on(|p: &mut Talk, _| p.ask.open = false), vec![
        div("flex flex-col gap-3", v),
        div("mt-4 flex shrink-0 items-center gap-2 border-t border-line pt-4", [
            field("field min-w-0 flex-1", Field { key: "ask".into(), value: k.q.clone(), hint: "ask about this thread…".into(), ..Default::default() }),
            div("btn btn-amber shrink-0 !px-4 disabled:opacity-50", [if k.busy { icon("loader-circle", 18.0, "spin") } else { icon("send", 18.0, "") }]).label("send question").tap(on(|p: &mut Talk, a| send(p, a))).off(off),
        ]),
    ])
}

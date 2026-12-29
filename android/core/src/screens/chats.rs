//! The list of conversations: src/routes/chats/+page.svelte
use super::*;
use super::parts::*;

#[derive(Default)]
pub struct Chats {
    d: Value,
    convs: Vec<Value>,
    unread: std::collections::HashMap<String, i64>,
    f: Folders,
}
fn id(c: &Value) -> &str {
    ["peer", "group", "name"].iter().map(|k| s(c, k)).find(|x| !x.is_empty()).unwrap_or("")
}
impl Chats {
    pub fn saw(&mut self, who: &str) {
        self.unread.remove(who);
    }
}
impl HasFolders for Chats {
    fn folders(&mut self) -> &mut Folders {
        &mut self.f
    }
}
impl Page for Chats {
    fn data(&mut self, _: &mut App, d: Value) {
        self.convs = d["convs"].as_array().cloned().unwrap_or_default();
        self.unread = d["unread"].as_object().into_iter().flatten().filter_map(|(k, v)| Some((k.clone(), v.as_i64()?))).collect();
        self.f = Folders { all: d["folders"].as_array().cloned().unwrap_or_default(), kind: "c", at: std::mem::take(&mut self.f.at), ..Default::default() };
        self.d = d;
    }
    fn typed(&mut self, _: &mut App, _: &str, v: &str) {
        self.f.name = v.into();
    }
    fn enter(&mut self, a: &mut App, _: &str) {
        folder_enter(self, a);
    }
    fn back(&mut self, _: &mut App) -> bool {
        std::mem::take(&mut self.f.edit)
    }
    /// coming back to the list shows what changed while a chat was open
    fn shown(&mut self, a: &mut App) {
        a.reload();
    }
    fn news(&self) -> bool {
        self.convs.iter().any(|c| c["muted"] != true && self.unread.contains_key(id(c)))
    }
    fn heard(&mut self, a: &mut App, m: &Value) {
        if m["type"] != "msg" {
            return;
        }
        let group = !s(m, "group").is_empty();
        let who = s(m, if group { "group" } else { "from" }).to_string();
        if who.is_empty() {
            return;
        }
        let old = self.convs.iter().position(|c| id(c) == who).map(|i| self.convs.remove(i));
        let name = old.as_ref().map(|c| s(c, "name").to_string()).unwrap_or_else(|| if !group && !s(m, "from_name").is_empty() { s(m, "from_name").into() } else { who.clone() });
        let text = if self.d["previews"] == true { s(m, "text") } else { "" };
        self.convs.insert(0, json!({ if group { "group" } else { "peer" }: who, "last": m["ts"], "preview": text, "name": name, "muted": old.is_some_and(|c| c["muted"] == true), "href": if group { format!("/~{who}") } else { format!("/chat/{who}") } }));
        let open = if group { format!("/~{who}") } else { format!("/chat/{who}") };
        if a.here() != open {
            *self.unread.entry(who).or_default() += 1;
        }
    }
    fn over(&self, _: &App) -> Vec<Node> {
        folder_box::<Chats>(&self.f, &self.convs.iter().map(|c| (id(c).to_string(), s(c, "name").to_string())).collect::<Vec<_>>(), "chats")
    }
    fn view(&self, _: &App) -> Node {
        let rows: Vec<Node> = self.convs.iter().filter(|c| self.f.holds(id(c))).map(|c| {
            let last = c["last"].as_f64().unwrap_or(0.0);
            let day = day_label(last);
            let n = self.unread.get(id(c)).copied().unwrap_or(0);
            div("card person", [
                div("flex items-center gap-2", [
                    t("min-w-0 truncate text-[15px] font-medium tracking-[-0.01em]", s(c, "name").to_string()),
                    if c["muted"] == true { t("text-[10px] text-mute", "muted") } else { none() },
                    t("ml-auto shrink-0 text-[10px] tabular-nums text-mute whitespace-nowrap", if day == "today" { clock(last) } else { day }),
                    if n > 0 { div("flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-ink", [t("", n.to_string())]) } else { none() },
                ]),
                if s(c, "preview").is_empty() { none() } else { t("line-clamp-1 max-w-[60ch] text-[12.5px] text-ink-soft", s(c, "preview").to_string()) },
            ]).go(if !s(c, "href").is_empty() { s(c, "href").to_string() } else if !s(c, "group").is_empty() { format!("/~{}", s(c, "group")) } else { format!("/chat/{}", s(c, "peer")) })
        }).collect();
        div("", [
            folder_bar::<Chats>(&self.f),
            if !s(&self.d, "hub_error").is_empty() {
                t("mt-4 text-[13px] text-red-400", "chats unavailable — the realtime hub isn't reachable. try again shortly.")
            } else if !rows.is_empty() {
                div("mt-4 grid grid-cols-1 gap-2", rows)
            } else {
                rich("mt-4 text-[13px] text-faint", [run("", "no conversations yet. "), run("text-accent", "start talking").go("/"), run("", ", or search someone with the same vibe.")])
            },
        ])
    }
}

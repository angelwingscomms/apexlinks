//! The reading pages, drawn from the site's own HTML.
use crate::app::{App, Page};
use crate::html::{self, El};
use crate::net;
use crate::ui::*;

pub struct Words {
    html: Option<Vec<El>>,
    failed: bool,
}
impl Words {
    pub fn open(a: &mut App, path: &str) -> Words {
        let p = path.split(['?', '#']).next().unwrap().to_string();
        let file = net::file(&format!("pages/w{:x}", hash(&p)));
        let had = std::fs::read_to_string(&file).ok();
        let _ = a;
        let kept = had.as_ref().map(|h| html::parse(h));
        net::spawn(move || {
            let r = net::call("GET", &p, net::Body::None).filter(|r| r.ok());
            let page = r.map(|r| String::from_utf8_lossy(&r.body).into_owned());
            if page.is_some() && page == had {
                return;
            }
            if let Some(h) = &page {
                let _ = std::fs::write(file, h);
            }
            crate::app::post(Box::new(move |a: &mut App| {
                let uid = a.stack.iter().rev().find(|o| o.path.split(['?', '#']).next() == Some(&p)).map(|o| o.uid);
                a.with::<Words>(uid, |w, _| match page {
                    Some(h) => w.html = Some(html::parse(&h)),
                    None => w.failed = true,
                });
            }));
        });
        Words { html: kept, failed: false }
    }
}
impl Page for Words {
    fn view(&self, _: &App) -> Node {
        match &self.html {
            // the page's own <div class="wrap py-6"> is already around us
            Some(h) => div("", h.iter().flat_map(|e| if let El::Tag(t) = e { html::inside(t) } else { vec![] }).collect::<Vec<_>>()),
            None if self.failed => super::offline(),
            None => div("flex justify-center py-10", [icon("loader-circle", 22.0, "spin text-mute")]),
        }
    }
}

/// a page that is only ever a signpost
pub struct Pass;
impl Page for Pass {
    fn view(&self, _: &App) -> Node {
        none()
    }
}

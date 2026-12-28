//! The thin line between Rust and Android. Down: what the phone did. Up: what to paint or open.
use crate::app::{App, post};
use crate::tw::Env;
use crate::ui::{Cache, Layer, Ui, Wrap};
use jni::objects::{GlobalRef, JByteArray, JByteBuffer, JClass, JFloatArray, JObject, JStaticMethodID, JString, JValue};
use jni::signature::ReturnType;
use jni::sys::{JNI_VERSION_1_6, jboolean, jfloat, jint, jvalue};
use jni::{JNIEnv, JavaVM};
use std::cell::RefCell;
use std::collections::HashMap;
use std::ffi::c_void;
use std::sync::OnceLock;

static VM: OnceLock<JavaVM> = OnceLock::new();
static UP: OnceLock<GlobalRef> = OnceLock::new();

thread_local! {
    static APP: RefCell<Option<App>> = const { RefCell::new(None) };
    static CACHE: RefCell<Cache> = RefCell::default();
    static LAST: RefCell<HashMap<i32, u64>> = RefCell::default();
}

#[unsafe(no_mangle)]
pub extern "system" fn JNI_OnLoad(vm: JavaVM, _: *mut c_void) -> jint {
    let _ = VM.set(vm);
    std::panic::set_hook(Box::new(|p| log(&p.to_string())));
    JNI_VERSION_1_6
}

/// to the phone's log, under "apexlinks"
#[cfg(not(target_os = "android"))]
pub fn log(s: &str) {
    eprintln!("{s}"); // tests run on the computer
}
#[cfg(target_os = "android")]
pub fn log(s: &str) {
    #[link(name = "log")]
    unsafe extern "C" {
        fn __android_log_write(level: i32, tag: *const std::ffi::c_char, text: *const std::ffi::c_char) -> i32;
    }
    let s = std::ffi::CString::new(s.replace('\0', "")).unwrap();
    unsafe { __android_log_write(6, c"apexlinks".as_ptr(), s.as_ptr()) };
}

/// call Java from any thread
pub fn env<R>(f: impl FnOnce(&mut JNIEnv, &JClass) -> R) -> Option<R> {
    let vm = VM.get()?;
    let up = UP.get()?;
    let mut e = vm.attach_current_thread().ok()?;
    let cls = unsafe { JClass::from_raw(up.as_raw()) };
    let r = e.with_local_frame(32, |e| Ok::<_, jni::errors::Error>(f(e, &cls))).ok();
    if e.exception_check().unwrap_or(false) {
        let _ = e.exception_describe();
        let _ = e.exception_clear();
    }
    r
}
/// a call that takes words and numbers and gives nothing back
pub fn up(name: &str, words: &[&str], nums: &[i32]) {
    env(|e, c| {
        let w: Vec<JObject> = words.iter().map(|w| e.new_string(w).unwrap().into()).collect();
        let sig = format!("({}{})V", "Ljava/lang/String;".repeat(words.len()), "I".repeat(nums.len()));
        let args: Vec<JValue> = w.iter().map(JValue::Object).chain(nums.iter().map(|n| JValue::Int(*n))).collect();
        let _ = e.call_static_method(c, name, sig, &args);
    });
}
pub fn wake() {
    up("wake", &[], &[]);
}
pub fn timer(id: u32, ms: u32) {
    up("timer", &[], &[id as i32, ms as i32]);
}
pub fn toast(s: &str) {
    up("toast", &[s], &[]);
}
pub fn open_link(u: &str) {
    up("open", &[u], &[]);
}
pub fn hide_keys() {
    up("hideKeys", &[], &[]);
}
/// put the cursor in a box, `at` letters in (-1 for the end), once it is on the screen
pub fn focus(key: &str, at: i32) {
    up("focus", &[key], &[at]);
}
pub fn bars(light: bool) {
    up("bars", &[], &[light as i32]);
}
/// "photo", "file", "camera"; the answer comes back through Page::picked
pub fn pick(what: &str, kind: &str, many: bool) {
    up("pick", &[what, kind], &[many as i32]);
}
pub fn text_of(name: &str, words: &[&str], nums: &[i32]) -> String {
    env(|e, c| {
        let w: Vec<JObject> = words.iter().map(|w| e.new_string(w).unwrap().into()).collect();
        let sig = format!("({}{})Ljava/lang/String;", "Ljava/lang/String;".repeat(words.len()), "I".repeat(nums.len()));
        let args: Vec<JValue> = w.iter().map(JValue::Object).chain(nums.iter().map(|n| JValue::Int(*n))).collect();
        let o = e.call_static_method(c, name, sig, &args).ok()?.l().ok()?;
        (!o.is_null()).then(|| e.get_string(&JString::from(o)).map(String::from).unwrap_or_default())
    })
    .flatten()
    .unwrap_or_default()
}
/// a photo made smaller: longest side, quality
pub fn shrink(b: &[u8], side: i32, q: i32) -> Option<Vec<u8>> {
    env(|e, c| {
        let a = e.byte_array_from_slice(b).ok()?;
        let o = e.call_static_method(c, "shrink", "([BII)[B", &[(&a).into(), side.into(), q.into()]).ok()?.l().ok()?;
        (!o.is_null()).then(|| e.convert_byte_array(JByteArray::from(o)).ok()).flatten()
    })
    .flatten()
}
/// this thread will talk to Java often, so it stays signed in
pub fn stay() {
    let _ = VM.get().map(|v| v.attach_current_thread_permanently().map(|_| ()));
}
/// one packed picture of someone in the call; true when the screen needs a whole one to go on
pub fn frame(who: &str, b: &[u8], us: u64, flags: i32, turn: i32) -> bool {
    static ID: OnceLock<JStaticMethodID> = OnceLock::new();
    env(|e, c| {
        let id = *ID.get_or_init(|| e.get_static_method_id(c, "frame", "(Ljava/lang/String;[BJII)Z").unwrap());
        let (w, a) = (e.new_string(who).ok()?, e.byte_array_from_slice(b).ok()?);
        let args = [jvalue { l: w.as_raw() }, jvalue { l: a.as_raw() }, jvalue { j: us as i64 }, jvalue { i: flags }, jvalue { i: turn }];
        unsafe { e.call_static_method_unchecked(c, id, ReturnType::Primitive(jni::signature::Primitive::Boolean), &args) }.ok()?.z().ok()
    })
    .flatten()
    .unwrap_or(false)
}
pub fn bytes_up(name: &str, word: &str, b: &[u8]) {
    env(|e, c| {
        let (Ok(w), Ok(a)) = (e.new_string(word), e.byte_array_from_slice(b)) else { return };
        let _ = e.call_static_method(c, name, "(Ljava/lang/String;[B)V", &[(&w).into(), (&a).into()]);
    });
}

struct Words;
impl Wrap for Words {
    fn rule(&self, s: &str, runs: &[f32]) -> Vec<f32> {
        static ID: OnceLock<JStaticMethodID> = OnceLock::new();
        env(|e, c| {
            let id = *ID.get_or_init(|| e.get_static_method_id(c, "rule", "(Ljava/lang/String;[F)[F").unwrap());
            let w = e.new_string(s).ok()?;
            let r = e.new_float_array(runs.len() as i32).ok()?;
            e.set_float_array_region(&r, 0, runs).ok()?;
            let args = [jvalue { l: w.as_raw() }, jvalue { l: r.as_raw() }];
            let o = unsafe { e.call_static_method_unchecked(c, id, ReturnType::Array, &args) }.ok()?.l().ok()?;
            let o = JFloatArray::from(o);
            let mut v = vec![0.0; e.get_array_length(&o).ok()? as usize];
            e.get_float_array_region(&o, 0, &mut v).ok()?;
            Some(v)
        })
        .flatten()
        .unwrap_or_default()
    }
}

/// run something against the app, then paint once if anything changed
fn app<R: Default>(f: impl FnOnce(&mut App) -> R) -> R {
    APP.with(|c| {
        let Ok(mut b) = c.try_borrow_mut() else { return R::default() };
        let Some(a) = b.as_mut() else { return R::default() };
        let r = f(a);
        if a.dirty && a.e.w > 0.0 && (a.shown || a.call.is_some()) {
            a.dirty = false;
            let view = a.view();
            CACHE.with(|k| show(Ui::show(a.e, k, &Words, &view, &a.focus)));
        }
        r
    })
}

thread_local! {
    static HITS: RefCell<HashMap<i32, Vec<crate::ui::Hit>>> = RefCell::default();
}

fn show(layers: Vec<Layer>) {
    env(|e, c| {
        let ids: Vec<i32> = layers.iter().map(|l| l.id).collect();
        let Ok(a) = e.new_int_array(ids.len() as i32) else { return };
        let _ = e.set_int_array_region(&a, 0, &ids);
        let _ = e.call_static_method(c, "begin", "([I)V", &[(&a).into()]);
        HITS.with(|h| h.borrow_mut().clear());
        for l in layers {
            // a layer that did not change is not sent again
            let sum = crate::ui::hash(&(
                (&l.geo, l.parent, &l.ops, &l.strs, &l.videos.iter().map(|v| (&v.0, v.1)).collect::<Vec<_>>()),
                l.fields.iter().map(|(f, g)| (&f.key, &f.value, &f.hint, f.kind, f.max, g.map(f32::to_bits))).collect::<Vec<_>>(),
            ));
            let same = LAST.with(|m| m.borrow_mut().insert(l.id, sum) == Some(sum));
            let _ = e.with_local_frame(64 + l.strs.len() as i32 + 3 * l.fields.len() as i32 + l.says.len() as i32, |e| -> jni::errors::Result<()> {
                if same {
                    return Ok(());
                }
                let geo = e.new_int_array(9)?;
                e.set_int_array_region(&geo, 0, &l.geo)?;
                let ops = e.new_int_array(l.ops.len() as i32)?;
                e.set_int_array_region(&ops, 0, &l.ops)?;
                let words = |e: &mut JNIEnv, v: &[&str]| -> jni::errors::Result<jni::sys::jobjectArray> {
                    let a = e.new_object_array(v.len() as i32, "java/lang/String", JObject::null())?;
                    for (i, s) in v.iter().enumerate() {
                        let s = e.new_string(s)?;
                        e.set_object_array_element(&a, i as i32, &s)?;
                        e.delete_local_ref(s)?;
                    }
                    Ok(a.into_raw())
                };
                let strs = words(e, &l.strs.iter().map(String::as_str).collect::<Vec<_>>())?;
                let fw: Vec<&str> = l.fields.iter().flat_map(|(f, _)| [&*f.key, f.value.as_str(), &*f.hint]).chain(l.videos.iter().map(|v| v.0.as_str())).collect();
                let fw = words(e, &fw)?;
                let mut fi = vec![l.fields.len() as i32];
                for (f, g) in &l.fields {
                    fi.extend([f.max, f.kind, if f.dots { 2 } else { f.lines as i32 }]);
                    fi.extend(g.map(|v| v.to_bits() as i32));
                }
                for v in &l.videos {
                    fi.extend(v.1);
                    fi.push(v.2 as i32);
                }
                let fa = e.new_int_array(fi.len() as i32)?;
                e.set_int_array_region(&fa, 0, &fi)?;
                let sw = words(e, &l.says.iter().map(|s| s.1.as_str()).collect::<Vec<_>>())?;
                let si: Vec<i32> = l.says.iter().flat_map(|s| [s.0[0], s.0[1], s.0[2], s.0[3], s.2 as i32]).collect();
                let sa = e.new_int_array(si.len() as i32)?;
                e.set_int_array_region(&sa, 0, &si)?;
                let o = |r| unsafe { JObject::from_raw(r) };
                let (strs, fw, sw) = (o(strs), o(fw), o(sw));
                e.call_static_method(c, "layer", "(II[I[I[Ljava/lang/String;[Ljava/lang/String;[I[Ljava/lang/String;[I)V", &[
                    l.id.into(), l.parent.into(), (&geo).into(), (&ops).into(), (&strs).into(), (&fw).into(), (&fa).into(), (&sw).into(), (&sa).into(),
                ])?;
                Ok(())
            });
            if e.exception_check().unwrap_or(false) {
                let _ = e.exception_describe();
                let _ = e.exception_clear();
            }
            HITS.with(|h| h.borrow_mut().insert(l.id, l.hits));
        }
        LAST.with(|m| m.borrow_mut().retain(|k, _| ids.contains(k)));
        let _ = e.call_static_method(c, "end", "()V", &[]);
    });
}

// ---- from the phone ----

fn word(e: &mut JNIEnv, s: &JString) -> String {
    e.get_string(s).map(String::from).unwrap_or_default()
}

macro_rules! down {
    ($name:ident, |$e:ident $(, $a:ident : $t:ty)*| $(-> $r:ty)? $b:block) => {
        #[unsafe(no_mangle)]
        #[allow(unused_mut, unused_variables, clippy::too_many_arguments)]
        pub extern "system" fn $name<'l>(mut $e: JNIEnv<'l>, _: JClass<'l> $(, $a: $t)*) $(-> $r)? $b
    };
}

down!(Java_org_apexlinks_app_Core_start, |e, up: JClass<'l>, dir: JString<'l>| {
    let up = e.new_global_ref(up).unwrap();
    let _ = UP.set(up);
    let dir = word(&mut e, &dir);
    crate::net::start(&dir);
});
down!(Java_org_apexlinks_app_Core_open, |e, link: JString<'l>, d: jfloat, w: jfloat, h: jfloat, t: jfloat, r: jfloat, b: jfloat, l: jfloat, light: jboolean| {
    let link = word(&mut e, &link);
    APP.with(|c| {
        let mut c = c.borrow_mut();
        let ev = Env { d, w, h, safe: [t, r, b, l], light: light != 0 };
        if let Some(a) = &mut *c {
            a.resized(d, w, h, ev.safe, light != 0);
            a.reopened();
        } else {
            let mut a = App::new(ev, light != 0);
            a.go("/");
            a.start();
            *c = Some(a);
        }
    });
    LAST.with(|m| m.borrow_mut().clear());
    app(|a| {
        a.dirty = true;
        if !link.is_empty() && link != "/" {
            a.go(&link);
        }
    });
});
down!(Java_org_apexlinks_app_Core_size, |e, d: jfloat, w: jfloat, h: jfloat, t: jfloat, r: jfloat, b: jfloat, l: jfloat, light: jboolean| {
    app(|a| a.resized(d, w, h, [t, r, b, l], light != 0));
});
// 0 nothing there, 1 done, 2 done and the keyboard stays
down!(Java_org_apexlinks_app_Core_tap, |e, layer: jint, x: jfloat, y: jfloat, long: jboolean, ox: jint, oy: jint| -> jint {
    let hit = HITS.with(|h| {
        let h = h.borrow();
        let v = h.get(&layer)?;
        let on = v.iter().rev().find(|h| x >= h.r[0] && x < h.r[2] && y >= h.r[1] && y < h.r[3] && (long == 0 || h.hold.is_some()))?;
        Some((if long != 0 { on.hold.clone() } else { on.tap.clone() }?, on.r, on.keep))
    });
    app(|a| {
        let was = std::mem::take(&mut a.drop);
        a.dirty |= !was.is_empty() || hit.is_some();
        a.was = was;
        if let Some((f, r, _)) = &hit {
            let d = a.e.d;
            a.at = [(r[0] + ox as f32) / d, (r[1] + oy as f32) / d, (r[2] + ox as f32) / d, (r[3] + oy as f32) / d];
            f(a);
        }
    });
    hit.map_or(0, |h| 1 + h.2 as jint)
});
down!(Java_org_apexlinks_app_Core_back, |e| -> jboolean { app(|a| a.back()) as jboolean });
down!(Java_org_apexlinks_app_Core_drain, |e| { app(|a| a.drain()); });
down!(Java_org_apexlinks_app_Core_timer, |e, id: jint| { app(|a| a.timer(id as u32)); });
down!(Java_org_apexlinks_app_Core_typed, |e, k: JString<'l>, v: JString<'l>| {
    let (k, v) = (word(&mut e, &k), word(&mut e, &v));
    app(|a| a.typed(&k, &v));
});
down!(Java_org_apexlinks_app_Core_enter, |e, k: JString<'l>| {
    let k = word(&mut e, &k);
    app(|a| a.enter(&k));
});
down!(Java_org_apexlinks_app_Core_focus, |e, k: JString<'l>, on: jboolean| {
    let k = word(&mut e, &k);
    app(|a| a.focused(&k, on != 0));
});
down!(Java_org_apexlinks_app_Core_visible, |e, on: jboolean| { app(|a| a.visible(on != 0)); });
down!(Java_org_apexlinks_app_Core_scrolled, |e, y: jint, max: jint| { app(|a| a.scrolled(y, max)); });
down!(Java_org_apexlinks_app_Core_said, |e, k: JString<'l>, v: JString<'l>| {
    let (k, v) = (word(&mut e, &k), word(&mut e, &v));
    app(|a| crate::screens::said(a, &k, &v));
});
down!(Java_org_apexlinks_app_Core_picked, |e, what: JString<'l>, name: JString<'l>, kind: JString<'l>, b: JByteArray<'l>| {
    let (w, n, k) = (word(&mut e, &what), word(&mut e, &name), word(&mut e, &kind));
    let b = e.convert_byte_array(b).unwrap_or_default();
    // may come from any thread
    post(Box::new(move |a| a.picked(&w, n, k, b)));
});
// a picture for the painter, from the network. Called on Java's picture thread
down!(Java_org_apexlinks_app_Core_fetch, |e, url: JString<'l>| -> jni::sys::jbyteArray {
    let url = word(&mut e, &url);
    let ok = crate::net::call("GET", &url, crate::net::Body::None).filter(|r| r.ok());
    ok.and_then(|r| e.byte_array_from_slice(&r.body).ok()).map_or(std::ptr::null_mut(), |a| a.into_raw())
});
down!(Java_org_apexlinks_app_Core_icon, |e, i: jint| -> jni::sys::jfloatArray {
    let v = if i >= 1000 { crate::icons::STICKERS[i as usize - 1000].4 } else { crate::icons::ICONS[i as usize].1 };
    let Ok(a) = e.new_float_array(v.len() as i32) else { return std::ptr::null_mut() };
    let _ = e.set_float_array_region(&a, 0, v);
    a.into_raw()
});

// an alert came in, maybe with the app closed
down!(Java_org_apexlinks_app_Core_pushed, |e, b: JByteArray<'l>| -> jni::sys::jobjectArray {
    let b = e.convert_byte_array(b).unwrap_or_default();
    let v = APP.with(|c| match c.try_borrow_mut() {
        Ok(mut c) => crate::alerts::arrived(c.as_mut(), &b),
        Err(_) => crate::alerts::arrived(None, &b),
    });
    let Some(v) = v else { return std::ptr::null_mut() };
    let Ok(a) = e.new_object_array(v.len() as i32, "java/lang/String", JObject::null()) else { return std::ptr::null_mut() };
    for (i, s) in v.iter().enumerate() {
        if let Ok(s) = e.new_string(s) {
            let _ = e.set_object_array_element(&a, i as i32, &s);
        }
    }
    a.into_raw()
});
down!(Java_org_apexlinks_app_Core_pressed, |e, conv: JString<'l>, kind: JString<'l>, to: JString<'l>, text: JString<'l>| {
    let v = [&conv, &kind, &to, &text].map(|x| word(&mut e, x));
    crate::alerts::pressed(&v[0], &v[1], &v[2], &v[3]);
});

// ---- a call ----

/// 20 ms of sound shared with Java, without a copy
fn step<'a>(e: &JNIEnv, b: &JByteBuffer) -> Option<&'a mut [i16]> {
    let p = e.get_direct_buffer_address(b).ok()?;
    (e.get_direct_buffer_capacity(b).ok()? >= crate::voice::STEP * 2).then(|| unsafe { std::slice::from_raw_parts_mut(p.cast(), crate::voice::STEP) })
}
down!(Java_org_apexlinks_app_Core_mouth, |e, b: JByteBuffer<'l>| {
    if let Some(b) = step(&e, &b) {
        crate::line::tell(crate::line::Do::Sound(crate::voice::pack(b)));
    }
});
down!(Java_org_apexlinks_app_Core_ear, |e, b: JByteBuffer<'l>| {
    if let Some(b) = step(&e, &b) {
        crate::voice::mix(b);
    }
});
down!(Java_org_apexlinks_app_Core_eye, |e, b: JByteArray<'l>, us: jni::sys::jlong, flags: jint| {
    crate::line::tell(crate::line::Do::Frame(e.convert_byte_array(b).unwrap_or_default(), us as u64, flags));
});

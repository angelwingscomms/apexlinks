package org.apexlinks.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.util.*;

/** The one window. Rust decides everything; this opens, asks, and passes along. */
public final class Main extends Activity {
    static final Handler ui = new Handler(Looper.getMainLooper());
    static Main now;
    private static boolean started;
    private FrameLayout root;
    private int w, h;

    static synchronized void boot(Context c) {
        if (started) return;
        started = true;
        Ink.app = c.getApplicationContext();
        Ink.d = c.getResources().getDisplayMetrics().density;
        Core.start(Main.class, c.getFilesDir().getPath());
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        boot(this);
        now = this;
        Layer.all.clear();
        Window win = getWindow();
        win.setStatusBarColor(0); win.setNavigationBarColor(0);
        if (Build.VERSION.SDK_INT >= 29) win.setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 28) win.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        if (Build.VERSION.SDK_INT >= 30) win.setDecorFitsSystemWindows(false);
        else win.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        root = new FrameLayout(this);
        root.setFocusableInTouchMode(true);
        root.setDefaultFocusHighlightEnabled(false); // it would tint the whole screen after a key press
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v, in) -> { fit(in); return in; });
        root.addOnLayoutChangeListener((v, l, t, r, bt, a, c, d, e) -> { if (r - l != w || bt - t != h) fit(root.getRootWindowInsets()); });
        if (Build.VERSION.SDK_INT >= 30) {
            // the size is already known, so the first frame can be the real screen
            WindowMetrics m = getWindowManager().getCurrentWindowMetrics();
            fit(m.getWindowInsets(), m.getBounds().width(), m.getBounds().height());
        }
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::onBackPressed);
    }

    private String link(Intent i) {
        Uri u = i == null ? null : i.getData();
        return u == null ? "" : u.toString();
    }

    private boolean open;
    private void fit(WindowInsets in) { fit(in, root.getWidth(), root.getHeight()); }
    private void fit(WindowInsets in, int width, int height) {
        if (in == null || width == 0) return;
        w = width; h = height;
        int t, r, b, l, keys = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets s = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            t = s.top; r = s.right; b = s.bottom; l = s.left;
            keys = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else {
            t = in.getSystemWindowInsetTop(); r = in.getSystemWindowInsetRight(); l = in.getSystemWindowInsetLeft(); b = in.getSystemWindowInsetBottom();
            if (b > 160 * Ink.d) { keys = b; b = 0; }
        }
        if (keys > b) b = 0; else keys = 0;
        float d = Ink.d = getResources().getDisplayMetrics().density;
        if (!open) {
            open = true;
            Core.open(link(getIntent()), d, w / d, (h - keys) / d, t / d, r / d, b / d, l / d, light());
        } else Core.size(d, w / d, (h - keys) / d, t / d, r / d, b / d, l / d, light());
    }

    private boolean light() { return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) != Configuration.UI_MODE_NIGHT_YES; }

    @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); fit(root.getRootWindowInsets()); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); String u = link(i); if (!u.isEmpty()) Core.said("link", u); }
    @Override protected void onStart() { super.onStart(); if (open) Core.visible(true); }
    @Override protected void onStop() { super.onStop(); Core.visible(false); }
    @Override protected void onDestroy() { super.onDestroy(); if (now == this) now = null; }
    @Override public void onBackPressed() { if (!Core.back()) moveTaskToBack(true); }
    @Override public void onTrimMemory(int level) { super.onTrimMemory(level); if (level >= TRIM_MEMORY_BACKGROUND) Ink.trim(); }

    // ---- asked for by Rust ----

    static void wake() { ui.post(Core::drain); }
    static void timer(int id, int ms) { ui.postDelayed(() -> Core.timer(id), ms); }
    static float[] rule(String s, float[] runs) { return Ink.rule(s, runs); }
    static void toast(String s) { ui.post(() -> Toast.makeText(Ink.app, s, Toast.LENGTH_LONG).show()); }

    static boolean painting;
    private static int fog; // the sheet that blurs the page under it, or 0
    static void begin(int[] ids) {
        painting = true; fog = 0;
        if (now == null) return;
        Set<Integer> keep = new HashSet<>();
        for (int i : ids) keep.add(i);
        for (int i = Layer.all.size() - 1; i >= 0; i--) {
            Layer l = Layer.all.valueAt(i);
            if (keep.contains(l.id)) { if (l.blurs) fog = l.id; continue; }
            Layer.all.removeAt(i);
            if (l.getParent() != null) ((ViewGroup) l.getParent()).removeView(l);
        }
        order = ids;
    }
    private static int[] order;

    static void layer(int id, int parent, int[] g, int[] ops, String[] strs, String[] fw, int[] fi, String[] says, int[] sg) {
        if (now == null) return;
        Layer l = Layer.all.get(id);
        if (l == null) { l = new Layer(now); l.id = id; Layer.all.put(id, l); }
        l.parent = parent;
        if (g[8] == 3) fog = id;
        ViewGroup into = id == 0 || parent == 0 && over(id) ? now.root : Layer.all.get(parent).body;
        if (l.getParent() != into) {
            if (l.getParent() != null) ((ViewGroup) l.getParent()).removeView(l);
            into.addView(l);
        }
        l.set(g, ops, strs, fw, fi, says, sg);
    }

    /** the sheet that blurs, and whatever is above it, sit outside the page being blurred */
    private static boolean over(int id) {
        for (int i : order) { if (fog != 0 && i == fog) return true; if (i == id) break; }
        return false;
    }

    static void end() {
        painting = false;
        if (now == null) return;
        // floating sheets sit on top in the order Rust named them
        for (int id : order) { Layer l = Layer.all.get(id); if (id != 0 && l != null && l.parent == 0) l.bringToFront(); }
        if (Build.VERSION.SDK_INT >= 31) Layer.all.get(0).fog(fog != 0);
    }

    static void open(String url) {
        if (now == null) return;
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE);
        // google's page opens as a sheet over the app when the browser can do that
        if (url.startsWith("https://accounts.google.com/")) { Bundle b = new Bundle(); b.putBinder("android.support.customtabs.extra.SESSION", null); i.putExtras(b); }
        try {
            if (Build.VERSION.SDK_INT >= 30 && url.startsWith("https://apexlinks.org/")) i.addFlags(Intent.FLAG_ACTIVITY_REQUIRE_NON_BROWSER);
            now.startActivity(i.setFlags(i.getFlags() & ~Intent.FLAG_ACTIVITY_REQUIRE_NON_BROWSER));
        } catch (ActivityNotFoundException e) { toast("nothing on this phone can open that."); }
    }

    static void focus(String key, int at) {
        ui.post(() -> {
            Layer.Type t = Layer.field(key);
            if (t == null || now == null) return;
            t.requestFocus();
            t.setSelection(at < 0 ? t.length() : Math.min(at, t.length()));
            ((InputMethodManager) now.getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(t, 0);
        });
    }
    /** where the cursor is in a box, or -1 */
    static String cursor(String key) { Layer.Type t = Layer.field(key); return t == null ? "-1" : Integer.toString(t.getSelectionStart()); }

    /** the small knock under a tab */
    static void tick() { if (now != null) now.root.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); }
    static void hideKeys() { ui.post(Main::blur); }
    static void blur() {
        if (now == null || !(now.getCurrentFocus() instanceof Layer.Type t)) return;
        now.root.requestFocus();
        ((InputMethodManager) now.getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(t.getWindowToken(), 0);
    }

    private static boolean bright;
    private static AlertDialog.Builder ask() { return new AlertDialog.Builder(now, bright ? android.R.style.Theme_DeviceDefault_Light_Dialog_Alert : android.R.style.Theme_DeviceDefault_Dialog_Alert); }

    static void bars(int light) {
        bright = light == 1;
        if (now == null) return;
        now.getWindow().setBackgroundDrawable(new ColorDrawable(light == 1 ? 0xfff5f2ec : 0xff0b0b0c));
        View v = now.getWindow().getDecorView();
        Runnable set = () -> {
            int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, s = v.getSystemUiVisibility();
            v.setSystemUiVisibility(light == 1 ? s | f : s & ~f);
        };
        if (Build.VERSION.SDK_INT >= 30) set.run();
        else ui.post(set); // before 11 this is called in the middle of a layout, where the phone forgets it
    }

    static void copy(String s) { ((ClipboardManager) Ink.app.getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("", s)); }
    static void share(String title, String url) {
        if (now != null) now.startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, url), null));
    }

    // ---- permissions, photos, files, place ----

    private static final android.util.SparseArray<Runnable[]> waits = new android.util.SparseArray<>();
    private static int ask = 100;

    static void may(String[] what, Runnable yes, Runnable no) {
        if (now == null) { no.run(); return; }
        List<String> need = new ArrayList<>();
        for (String p : what) if (now.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) need.add(p);
        if (need.isEmpty()) { yes.run(); return; }
        waits.put(++ask, new Runnable[]{yes, no});
        now.requestPermissions(need.toArray(new String[0]), ask);
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] got) {
        Runnable[] r = waits.get(code);
        waits.remove(code);
        if (r == null) return;
        // the first one asked for is the one that matters; a camera is a bonus on top of a mic
        r[p.length > 0 && checkSelfPermission(p[0]) == PackageManager.PERMISSION_GRANTED ? 0 : 1].run();
    }

    private static String picking = "";
    static void pick(String what, String type, int many) {
        if (now == null) return;
        picking = what;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, many == 1);
        if (Build.VERSION.SDK_INT >= 33 && type.startsWith("image/")) {
            i = new Intent(MediaStore.ACTION_PICK_IMAGES).setType(type);
            if (many == 1) i.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, 6);
        }
        try { now.startActivityForResult(i, 7); } catch (ActivityNotFoundException e) { toast("nothing on this phone can pick a file."); }
    }
    @Override protected void onActivityResult(int code, int res, Intent d) {
        if (code == 8) { keep(res == RESULT_OK && d != null ? d.getData() : null); return; }
        if (code != 7 || res != RESULT_OK || d == null) return;
        List<Uri> us = new ArrayList<>();
        if (d.getClipData() != null) for (int i = 0; i < d.getClipData().getItemCount(); i++) us.add(d.getClipData().getItemAt(i).getUri());
        else if (d.getData() != null) us.add(d.getData());
        String what = picking;
        new Thread(() -> { for (Uri u : us) read(what, u); }).start();
    }
    void read(String what, Uri u) {
        String name = "file";
        try (android.database.Cursor c = getContentResolver().query(u, new String[]{"_display_name", "_size"}, null, null, null)) {
            if (c != null && c.moveToFirst()) { name = c.getString(0); if (c.getLong(1) > 60 << 20) { toast("that file is too big."); return; } }
        } catch (Exception ignored) {}
        try (InputStream in = getContentResolver().openInputStream(u)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            String t = getContentResolver().getType(u);
            Core.picked(what, name, t == null ? "application/octet-stream" : t, o.toByteArray());
        } catch (Exception e) { toast("could not read that file."); }
    }

    static byte[] shrink(byte[] b, int side, int q) {
        Bitmap m = Ink.decode(b, side);
        if (m == null) return null;
        if (m.getConfig() == Bitmap.Config.HARDWARE) m = m.copy(Bitmap.Config.ARGB_8888, false);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        m.compress(Build.VERSION.SDK_INT >= 30 ? Bitmap.CompressFormat.WEBP_LOSSY : Bitmap.CompressFormat.WEBP, q, o);
        return o.toByteArray();
    }

    /** where the phone is, roughly: "lat,lon", or "" when it will not say */
    @SuppressWarnings("MissingPermission")
    static void locate() {
        may(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION}, () -> {
            var m = (android.location.LocationManager) Ink.app.getSystemService(LOCATION_SERVICE);
            boolean[] done = {false};
            android.location.LocationListener[] on = {null};
            java.util.function.Consumer<android.location.Location> say = l -> {
                if (done[0]) return;
                done[0] = true;
                if (on[0] != null) m.removeUpdates(on[0]);
                Core.said("place", l == null ? "" : l.getLatitude() + "," + l.getLongitude());
            };
            android.location.Location best = null;
            for (String p : m.getProviders(true)) try {
                var l = m.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            } catch (SecurityException ignored) {}
            if (best != null && System.currentTimeMillis() - best.getTime() < 600_000) { say.accept(best); return; }
            var last = best;
            on[0] = new android.location.LocationListener() {
                public void onLocationChanged(android.location.Location l) { say.accept(l); }
                public void onStatusChanged(String p, int s, Bundle b) {}
                public void onProviderEnabled(String p) {}
                public void onProviderDisabled(String p) {}
            };
            for (String p : m.getProviders(true)) if (!p.equals("passive")) try { m.requestLocationUpdates(p, 0, 0, on[0]); } catch (Exception ignored) {}
            ui.postDelayed(() -> say.accept(last), 10_000);
        }, () -> Core.said("place", ""));
    }

    static void confirm(String q) {
        if (now != null) ask().setMessage(q).setNegativeButton(android.R.string.cancel, null).setPositiveButton(android.R.string.ok, (d, w) -> Core.said("yes", "")).show();
    }

    /** the time somewhere else, and how far that is from here */
    static String zone(String id) {
        TimeZone z = TimeZone.getTimeZone(id), mine = TimeZone.getDefault();
        var f = new java.text.SimpleDateFormat("HH:mm", Locale.ENGLISH);
        f.setTimeZone(z);
        long now = System.currentTimeMillis();
        String t = f.format(new Date(now));
        float h = (z.getOffset(now) - mine.getOffset(now)) / 3600000f;
        if (h == 0) return t;
        return t + " · " + (h % 1 == 0 ? Integer.toString((int) Math.abs(h)) : Float.toString(Math.abs(h))) + "h " + (h > 0 ? "ahead" : "behind") + " you";
    }

    /** a day, then a time */
    static void when() {
        if (now == null) return;
        Calendar c = Calendar.getInstance();
        new android.app.DatePickerDialog(now, (v, y, m, d) -> new android.app.TimePickerDialog(now, (t, h, n) -> {
            c.set(y, m, d, h, n, 0);
            Core.said("when", Long.toString(c.getTimeInMillis()));
        }, c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE), android.text.format.DateFormat.is24HourFormat(now)).show(), c.get(Calendar.YEAR), c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH)).show();
    }

    static void choose(String all, String is) {
        if (now == null) return;
        String[] v = all.split("\n");
        ask().setSingleChoiceItems(v, Arrays.asList(v).indexOf(is), (d, i) -> { d.dismiss(); Core.said("chose", v[i]); }).show();
    }
    static String currencies() {
        TreeSet<String> v = new TreeSet<>();
        for (Currency c : Currency.getAvailableCurrencies()) v.add(c.getCurrencyCode());
        return String.join("\n", v);
    }

    // ---- a picture, a sound or a file that only lives in memory ----

    static void blob(String url, byte[] b) { Ink.put(url, b); }
    static void unblob(String url) { Ink.drop(url); }

    private static android.media.MediaPlayer tape;
    static void listen(String none, byte[] b) {
        sound("stop");
        try {
            tape = new android.media.MediaPlayer();
            tape.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build());
            tape.setDataSource(new android.media.MediaDataSource() {
                public long getSize() { return b.length; }
                public void close() {}
                public int readAt(long at, byte[] o, int off, int n) {
                    if (at >= b.length) return -1;
                    n = (int) Math.min(n, b.length - at);
                    System.arraycopy(b, (int) at, o, off, n);
                    return n;
                }
            });
            tape.prepare();
            tape.start();
        } catch (Exception e) { sound("stop"); toast("this phone cannot play that."); }
    }
    static void sound(String what) {
        if (tape == null) return;
        if (what.equals("stop")) { tape.release(); tape = null; }
        else if (tape.isPlaying()) tape.pause(); else tape.start();
    }
    /** playing or not, seconds in, seconds in all */
    static String heard() { return tape == null ? "" : (tape.isPlaying() ? 1 : 0) + " " + tape.getCurrentPosition() / 1000 + " " + Math.max(0, tape.getDuration()) / 1000; }

    private static byte[] saving;
    static void save(String name, byte[] b) {
        if (now == null) return;
        saving = b;
        String t = java.net.URLConnection.guessContentTypeFromName(name);
        try { now.startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(t == null ? "application/octet-stream" : t).putExtra(Intent.EXTRA_TITLE, name), 8); }
        catch (ActivityNotFoundException e) { toast("nothing on this phone can save a file."); }
    }
    private void keep(Uri u) {
        byte[] b = saving;
        saving = null;
        if (u == null || b == null) return;
        new Thread(() -> {
            try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(b); toast("saved."); } catch (Exception e) { toast("could not save it."); }
        }).start();
    }

    // ---- alerts ----

    static String pushState() { return Integer.toString(Push.state()); }
    static void pushOn(String key) { Push.on(key); }
    static void pushOff() { Push.off(); }
    static void unalert(String conv) { Push.shut(conv); }

    // ---- calls ----

    /** says 0 for no microphone, 1 for microphone only, 2 for microphone and camera */
    static void mayCall(int video) {
        String mic = Manifest.permission.RECORD_AUDIO, cam = Manifest.permission.CAMERA;
        Runnable tell = () -> ui.post(() -> Core.said("call", Ink.app.checkSelfPermission(mic) != PackageManager.PERMISSION_GRANTED ? "0"
            : video == 1 && Ink.app.checkSelfPermission(cam) == PackageManager.PERMISSION_GRANTED ? "2" : "1"));
        may(video == 1 ? new String[]{mic, cam} : new String[]{mic}, tell, tell);
    }
    static void ring(int on) { Call.ring(on == 1); }
    static void callOpen() { Call.open(); }
    static void callOver() { Call.over(); }
    static void mic(int on) { Call.mic(on == 1); }
    static void eye(String mime, int on, int bits, int half) { Eye.set(mime, on == 1, bits, half == 1); }
    static void eyeKey() { Eye.key(); }
    static boolean frame(String who, byte[] b, long us, int flags, int turn) { return Call.frame(who, b, us, flags, turn); }
    static void pip() {
        if (now != null && now.getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE))
            now.enterPictureInPictureMode(new android.app.PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(3, 4)).build());
    }
    @Override public void onPictureInPictureModeChanged(boolean on, Configuration c) { super.onPictureInPictureModeChanged(on, c); Core.said("pip", on ? "1" : ""); }
}

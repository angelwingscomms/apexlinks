package org.apexlinks.app;

import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.text.*;
import android.text.method.PasswordTransformationMethod;
import android.util.SparseArray;
import android.view.*;
import android.view.accessibility.*;
import android.view.animation.PathInterpolator;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.OverScroller;
import java.util.*;

/**
 * One sheet of the screen: a window onto a body that may be bigger than it. Scrolling only slides
 * the body, so nothing is painted again and no Rust runs.
 */
final class Layer extends ViewGroup {
    static final SparseArray<Layer> all = new SparseArray<>();
    private static final PathInterpolator studio = new PathInterpolator(.16f, 1, .3f, 1);

    int id, parent, axis, cw, ch, at, drawn;
    boolean end, slides, blurs, fresh = true;
    final Rect geo = new Rect();
    final Body body;
    private final OverScroller fling;
    private final int slop, fastest;
    private VelocityTracker speed;
    private EdgeEffect2 edge;
    private float lx, ly;
    private boolean dragging;

    Layer(Context c) {
        super(c);
        fling = new OverScroller(c);
        ViewConfiguration v = ViewConfiguration.get(c);
        slop = v.getScaledTouchSlop(); fastest = v.getScaledMaximumFlingVelocity();
        addView(body = new Body(c));
        edge = new EdgeEffect2(c);
        setWillNotDraw(true);
    }

    static Type field(String key) {
        for (int i = all.size() - 1; i >= 0; i--) { Type t = all.valueAt(i).body.fields.get(key); if (t != null) return t; }
        return null;
    }
    static void repaint() { for (int i = 0; i < all.size(); i++) all.valueAt(i).body.invalidate(); }

    void set(int[] g, int[] ops, String[] strs, String[] fw, int[] fi, String[] says, int[] sg) {
        boolean bottom = end && !fresh && at >= max() - Ink.d * 60;
        int was = max();
        geo.set(g[0], g[1], g[0] + g[2], g[1] + g[3]);
        cw = Math.max(g[4], g[2]); ch = Math.max(g[5], g[3]); axis = g[6]; end = g[8] == 1; slides = g[8] == 2; blurs = g[8] == 3;
        body.ops = ops; body.strs = strs; body.says = says; body.sg = sg;
        body.fields(fw, fi);
        body.invalidate();
        body.requestLayout();
        // a chat opens at its newest line, stays there, and does not jump when older lines arrive on top
        if (end && (fresh || bottom)) at = max();
        else if (end && at < Ink.d * 400) at += Math.max(0, max() - was);
        to(at);
        if (fresh && g[7] > 0) enter(g[7]);
        fresh = false;
    }

    private void enter(int how) {
        setAlpha(0);
        if (how == 1) { setTranslationY(10 * Ink.d); setScaleX(.98f); setScaleY(.98f); }
        if (how == 2) setTranslationX(-16 * Ink.d);
        if (how == 4) setTranslationY(10 * Ink.d);
        animate().alpha(1).translationX(0).translationY(0).scaleX(1).scaleY(1).setDuration(how == 1 ? 350 : 300).setInterpolator(studio).withLayer();
    }

    private boolean foggy;
    @android.annotation.TargetApi(31)
    void fog(boolean on) {
        if (on == foggy) return;
        foggy = on;
        float r = (12 * Ink.d - .5f) * 1.732f; // css counts 12 pixels of blur, Android counts further out
        setRenderEffect(on ? RenderEffect.createBlurEffect(r, r, Shader.TileMode.MIRROR) : null);
    }

    int max() { return Math.max(0, axis == 2 ? cw - geo.width() : ch - geo.height()); }

    void to(int v) {
        at = Math.max(0, Math.min(max(), v));
        if (axis == 2) body.setTranslationX(-at); else body.setTranslationY(-at);
        // pictures left out for being too far off come in as you get near them
        if (Ink.late && Math.abs(at - drawn) > (axis == 2 ? geo.width() : geo.height()) / 4) { drawn = at; Ink.late = false; repaint(); }
    }

    // sizes come from Rust, so there is nothing to ask the children
    @Override protected void onMeasure(int w, int h) { setMeasuredDimension(geo.width(), geo.height()); }
    @Override protected void onLayout(boolean c, int l, int t, int r, int b) { body.measure(0, 0); body.layout(0, 0, cw, ch); } // unmeasured, Android would skip its children

    // ---- scrolling ----

    @Override public boolean onInterceptTouchEvent(MotionEvent e) { return axis != 0 && track(e) && dragging; }
    @SuppressWarnings("ClickableViewAccessibility")
    @Override public boolean onTouchEvent(MotionEvent e) { return axis != 0 && track(e); }

    private boolean track(MotionEvent e) {
        float x = e.getX(), y = e.getY();
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN -> {
                lx = x; ly = y;
                dragging = !fling.isFinished();
                fling.forceFinished(true);
                // a list inside a list scrolls first
                if (axis == 1 && max() > 0) getParent().requestDisallowInterceptTouchEvent(true);
                if (speed == null) speed = VelocityTracker.obtain(); else speed.clear();
                speed.addMovement(e);
            }
            case MotionEvent.ACTION_MOVE -> {
                if (speed != null) speed.addMovement(e);
                float dx = lx - x, dy = ly - y, along = axis == 2 ? dx : dy, across = axis == 2 ? dy : dx;
                if (!dragging && Math.abs(along) > slop && Math.abs(along) > Math.abs(across) && max() > 0) {
                    dragging = true;
                    along -= Math.signum(along) * slop;
                    getParent().requestDisallowInterceptTouchEvent(true);
                }
                if (dragging) {
                    int want = at + Math.round(along);
                    if (want < 0) edge.pull(true, -want / (float) geo.height()); else if (want > max()) edge.pull(false, (want - max()) / (float) geo.height());
                    to(want);
                    moved();
                    lx = x; ly = y;
                }
            }
            case MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (dragging && speed != null) {
                    speed.computeCurrentVelocity(1000, fastest);
                    int v = (int) -(axis == 2 ? speed.getXVelocity() : speed.getYVelocity());
                    if (slides) {
                        int one = geo.width(), to = Math.max(0, Math.min(max() / Math.max(1, one), Math.round((at + v * .12f) / one)));
                        fling.startScroll(0, at, 0, to * one - at, 260);
                        Core.said("slide", Integer.toString(to));
                    } else fling.fling(0, at, 0, v, 0, 0, 0, max());
                    postInvalidateOnAnimation();
                }
                edge.release();
                dragging = false;
                if (speed != null) { speed.recycle(); speed = null; }
            }
        }
        return true;
    }

    @Override public void computeScroll() {
        if (!fling.computeScrollOffset()) return;
        to(fling.getCurrY());
        moved();
        if (!fling.isFinished()) {
            if ((at == 0 || at == max()) && fling.getFinalY() == at) edge.hit(at == 0, (int) fling.getCurrVelocity());
            postInvalidateOnAnimation();
        }
    }

    private boolean near;
    /** tells Rust only when an end comes close, which is when a page wants more rows */
    private void moved() {
        boolean n = at < 300 * Ink.d || at > max() - 300 * Ink.d;
        if (n && !near && axis == 1) Core.scrolled(at, max());
        near = n;
    }

    @Override protected void dispatchDraw(Canvas c) {
        super.dispatchDraw(c);
        if (axis == 1) edge.draw(c, getWidth(), getHeight(), this);
    }

    @Override public boolean requestChildRectangleOnScreen(View child, Rect r, boolean now) {
        if (axis == 1) {
            int pad = (int) (24 * Ink.d);
            if (r.bottom + pad > at + geo.height()) to(r.bottom + pad - geo.height());
            if (r.top - pad < at) to(r.top - pad);
        }
        return false;
    }

    /** the stretch at the end of a list, on phones that have it */
    private static final class EdgeEffect2 {
        final android.widget.EdgeEffect top, low;
        EdgeEffect2(Context c) { top = new android.widget.EdgeEffect(c); low = new android.widget.EdgeEffect(c); }
        void pull(boolean t, float by) { (t ? top : low).onPull(Math.min(1, by), .5f); }
        void hit(boolean t, int v) { android.widget.EdgeEffect e = t ? top : low; if (e.isFinished()) e.onAbsorb(v); }
        void release() { top.onRelease(); low.onRelease(); }
        void draw(Canvas c, int w, int h, View v) {
            boolean go = false;
            if (!top.isFinished()) { top.setSize(w, h); go = top.draw(c); }
            if (!low.isFinished()) { int k = c.save(); c.translate(-w, h); c.rotate(180, w, 0); low.setSize(w, h); go |= low.draw(c); c.restoreToCount(k); }
            if (go) v.postInvalidateOnAnimation();
        }
    }

    // ---- what is on the sheet ----

    final class Body extends ViewGroup {
        int[] ops = {}, sg = {}, fi = {};
        String[] strs = {}, says = {};
        private final LinkedHashMap<String, Type> fields = new LinkedHashMap<>();
        private float dx, dy;
        private boolean down, held;
        private final Runnable hold = () -> { if (down && press(dx, dy, true) > 0) { held = true; performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); } };

        Body(Context c) { super(c); setWillNotDraw(false); }

        @Override protected void onDraw(Canvas c) {
            if (!getLocalVisibleRect(Ink.near)) Ink.near.setEmpty();
            Ink.near.inset(-Ink.near.width() / 2, -Ink.near.height() / 2);
            if (Ink.draw(c, ops, strs)) postInvalidateOnAnimation();
        }
        @Override protected void onMeasure(int w, int h) { setMeasuredDimension(cw, ch); }
        @Override public boolean hasOverlappingRendering() { return true; }

        @Override protected void onLayout(boolean c, int x0, int y0, int x1, int y1) {
            for (int i = 0; i < getChildCount(); i++) {
                View v = getChildAt(i);
                if (v instanceof Type t) { t.measure(MeasureSpec.makeMeasureSpec(t.box.width(), MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(t.box.height(), MeasureSpec.EXACTLY)); t.layout(t.box.left, t.box.top, t.box.right, t.box.bottom); }
                else if (v instanceof Layer l) { l.measure(0, 0); l.layout(l.geo.left, l.geo.top, l.geo.right, l.geo.bottom); }
                else if (v.getTag() instanceof Rect r) { v.measure(MeasureSpec.makeMeasureSpec(r.width(), MeasureSpec.EXACTLY), MeasureSpec.makeMeasureSpec(r.height(), MeasureSpec.EXACTLY)); v.layout(r.left, r.top, r.right, r.bottom); }
            }
        }

        void fields(String[] w, int[] n) {
            fi = n;
            int count = n[0], k = 1;
            Set<String> gone = new HashSet<>(fields.keySet());
            for (int i = 0; i < count; i++, k += 12) {
                String key = w[i * 3];
                gone.remove(key);
                Type t = fields.get(key);
                if (t == null) { fields.put(key, t = new Type(getContext(), key, n[k + 1], n[k + 2] == 1)); addView(t); }
                t.set(w[i * 3 + 1], w[i * 3 + 2], n, k);
            }
            for (String g : gone) removeView(fields.remove(g));
            Call.windows(this, w, count * 3, n, k);
        }

        @SuppressWarnings("ClickableViewAccessibility")
        @Override public boolean onTouchEvent(MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN -> {
                    dx = e.getX(); dy = e.getY(); down = true; held = false;
                    postDelayed(hold, ViewConfiguration.getLongPressTimeout());
                }
                case MotionEvent.ACTION_MOVE -> { if (far(e)) stop(); }
                case MotionEvent.ACTION_CANCEL -> stop();
                case MotionEvent.ACTION_UP -> {
                    boolean go = down && !held && !far(e); // a busy phone may skip the moves of a quick swipe
                    stop();
                    if (go) {
                        int did = press(dx, dy, false);
                        if (did < 2) Main.blur();
                        if (did > 0) playSoundEffect(SoundEffectConstants.CLICK);
                    }
                }
            }
            return true;
        }
        private int press(float x, float y, boolean hold) {
            int[] o = new int[2];
            getLocationInWindow(o);
            return Core.tap(Layer.this.id, x, y, hold, o[0], o[1]);
        }
        private boolean far(MotionEvent e) { return Math.hypot(e.getX() - dx, e.getY() - dy) > slop; }
        private void stop() { down = false; removeCallbacks(hold); }

        // ---- for screen readers: every piece of text and every button, with its place ----

        @Override public AccessibilityNodeProvider getAccessibilityNodeProvider() {
            return new AccessibilityNodeProvider() {
                @Override public AccessibilityNodeInfo createAccessibilityNodeInfo(int v) {
                    if (v == HOST_VIEW_ID) {
                        AccessibilityNodeInfo i = AccessibilityNodeInfo.obtain(Body.this);
                        onInitializeAccessibilityNodeInfo(i);
                        for (int k = 0; k < says.length; k++) i.addChild(Body.this, k);
                        for (int k = 0; k < getChildCount(); k++) i.addChild(getChildAt(k)); // Android leaves these out once we answer for ourselves
                        return i;
                    }
                    if (v >= says.length) return null;
                    AccessibilityNodeInfo i = AccessibilityNodeInfo.obtain(Body.this, v);
                    i.setParent(Body.this); i.setPackageName(getContext().getPackageName());
                    Rect r = new Rect(sg[v * 5], sg[v * 5 + 1], sg[v * 5 + 2], sg[v * 5 + 3]), seen = new Rect();
                    i.setBoundsInParent(r);
                    int[] o = new int[2]; getLocationOnScreen(o);
                    r.offset(o[0], o[1]); i.setBoundsInScreen(r);
                    i.setText(says[v]); i.setClassName(sg[v * 5 + 4] == 1 ? "android.widget.Button" : "android.widget.TextView");
                    i.setEnabled(true); i.setFocusable(true);
                    i.setVisibleToUser(Layer.this.getGlobalVisibleRect(seen) && Rect.intersects(seen, r));
                    if (sg[v * 5 + 4] == 1) { i.setClickable(true); i.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK); }
                    i.addAction(focus == v ? AccessibilityNodeInfo.AccessibilityAction.ACTION_CLEAR_ACCESSIBILITY_FOCUS : AccessibilityNodeInfo.AccessibilityAction.ACTION_ACCESSIBILITY_FOCUS);
                    i.setAccessibilityFocused(focus == v);
                    return i;
                }
                @Override public boolean performAction(int v, int act, Bundle args) {
                    if (v == HOST_VIEW_ID || v >= says.length) return performAccessibilityAction(act, args);
                    if (act == AccessibilityNodeInfo.ACTION_CLICK) return press((sg[v * 5] + sg[v * 5 + 2]) / 2f, (sg[v * 5 + 1] + sg[v * 5 + 3]) / 2f, false) > 0;
                    if (act == AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS || act == AccessibilityNodeInfo.ACTION_CLEAR_ACCESSIBILITY_FOCUS) {
                        focus = act == AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS ? v : -1;
                        if (focus >= 0) requestChildRectangleOnScreen(Body.this, new Rect(sg[v * 5], sg[v * 5 + 1], sg[v * 5 + 2], sg[v * 5 + 3]), false);
                        AccessibilityEvent e = AccessibilityEvent.obtain(focus >= 0 ? AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED : AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED);
                        e.setSource(Body.this, v); e.setPackageName(getContext().getPackageName());
                        getParent().requestSendAccessibilityEvent(Body.this, e);
                        return true;
                    }
                    return false;
                }
            };
        }
        private int focus = -1;
        @Override public boolean dispatchHoverEvent(MotionEvent e) {
            if (e.getAction() != MotionEvent.ACTION_HOVER_MOVE && e.getAction() != MotionEvent.ACTION_HOVER_ENTER) return super.dispatchHoverEvent(e);
            for (int v = says.length - 1; v >= 0; v--) if (e.getX() >= sg[v * 5] && e.getX() < sg[v * 5 + 2] && e.getY() >= sg[v * 5 + 1] && e.getY() < sg[v * 5 + 3]) {
                if (v != focus) getAccessibilityNodeProvider().performAction(v, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null);
                return true;
            }
            return super.dispatchHoverEvent(e);
        }
    }

    /** Android's own text box, with nothing drawn but the words */
    static final class Type extends EditText {
        final Rect box = new Rect();
        final String key;
        private boolean mine;
        private int max = -1;

        Type(Context c, String key, int kind, boolean lines) {
            super(c);
            this.key = key;
            setBackground(null); setPadding(0, 0, 0, 0); setIncludeFontPadding(false);
            if (Build.VERSION.SDK_INT >= 28) setFallbackLineSpacing(false); // arabic, hindi: same line height as the site
            setGravity(Gravity.START | (lines ? Gravity.TOP : Gravity.CENTER_VERTICAL));
            int text = InputType.TYPE_CLASS_TEXT;
            setInputType(switch (kind) {
                case 1 -> text | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
                case 2 -> text | InputType.TYPE_TEXT_VARIATION_PASSWORD;
                case 3 -> InputType.TYPE_CLASS_NUMBER;
                case 5 -> InputType.TYPE_CLASS_PHONE;
                case 7 -> InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL;
                case 8 -> InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_VARIATION_PASSWORD;
                case 9 -> text | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS;
                default -> text | InputType.TYPE_TEXT_FLAG_AUTO_CORRECT | (lines || kind == 6 ? InputType.TYPE_TEXT_FLAG_CAP_SENTENCES | InputType.TYPE_TEXT_FLAG_MULTI_LINE : 0);
            });
            if (kind == 2 || kind == 8) setTransformationMethod(PasswordTransformationMethod.getInstance());
            setImeOptions((kind == 4 ? EditorInfo.IME_ACTION_SEARCH : lines || kind == 6 ? EditorInfo.IME_ACTION_NONE : EditorInfo.IME_ACTION_GO) | EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN);
            if (!lines && kind != 6) setSingleLine();
            if (kind == 1) setAutofillHints(View.AUTOFILL_HINT_EMAIL_ADDRESS);
            if (kind == 2) setAutofillHints(View.AUTOFILL_HINT_PASSWORD);
            // a picture pasted, dropped or sent by the keyboard becomes an attachment
            if (kind == 6 && Build.VERSION.SDK_INT >= 31) setOnReceiveContentListener(new String[]{"image/*"}, (v, in) -> {
                ClipData d = in.getClip();
                new Thread(() -> { for (int i = 0; i < d.getItemCount(); i++) if (d.getItemAt(i).getUri() != null) Main.now.read("file", d.getItemAt(i).getUri()); }).start();
                return d.getItemAt(0).getUri() == null ? in : null;
            });
            setOnEditorActionListener((v, a, e) -> {
                if (a == EditorInfo.IME_ACTION_NONE || a == EditorInfo.IME_NULL && (e == null || lines)) return false;
                if (e == null || e.getAction() == KeyEvent.ACTION_DOWN) Core.enter(key);
                return true;
            });
            addTextChangedListener(new TextWatcher() {
                public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
                public void onTextChanged(CharSequence s, int a, int b, int c) {}
                public void afterTextChanged(Editable s) { if (!mine) Core.typed(key, s.toString()); }
            });
        }

        void set(String value, String hint, int[] n, int k) {
            if (n[k] != max) { max = n[k]; setFilters(max > 0 ? new InputFilter[]{new InputFilter.LengthFilter(max)} : new InputFilter[0]); }
            float x = Ink.f(n[k + 3]), y = Ink.f(n[k + 4]), size = Ink.f(n[k + 7]), line = Ink.f(n[k + 11]);
            box.set(Math.round(x), Math.round(y), Math.round(x + Ink.f(n[k + 5])), Math.round(y + Ink.f(n[k + 6])));
            Ink.style(getPaint(), size, Ink.f(n[k + 8]), 400);
            setTypeface(Ink.face(400)); setTextSize(0, size);
            if (Build.VERSION.SDK_INT >= 28) setLineHeight(Math.round(line));
            // the web shares a line's spare room above and below the letters, Android puts it all below
            if (getGravity() == (Gravity.TOP | Gravity.START)) { Paint.FontMetricsInt m = getPaint().getFontMetricsInt(); setPadding(0, Math.max(0, (Math.round(line) - m.descent + m.ascent) / 2), 0, 0); }
            setTextColor(n[k + 9]); setHintTextColor(n[k + 10]);
            // the hint runs off the edge like the site's; only typed words wrap in the message box
            if (n[k + 1] == 6) setHorizontallyScrolling(value.isEmpty());
            setHint(hint);
            if (n[k + 2] == 2) setEllipsize(TextUtils.TruncateAt.END);
            if (Build.VERSION.SDK_INT >= 29) {
                GradientDrawable bar = new GradientDrawable(); bar.setSize(Math.round(1.5f * Ink.d), 0); bar.setColor(n[k + 9]); setTextCursorDrawable(bar);
            }
            if (!getText().toString().equals(value)) { mine = true; setText(value); setSelection(getText().length()); mine = false; }
        }

        @Override protected void onFocusChanged(boolean on, int dir, Rect r) {
            super.onFocusChanged(on, dir, r);
            if (Main.painting) Main.ui.post(() -> Core.focus(key, on)); else Core.focus(key, on);
        }
    }
}

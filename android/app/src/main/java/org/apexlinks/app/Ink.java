package org.apexlinks.app;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.Build;
import android.text.TextPaint;
import android.util.LruCache;
import android.util.SparseArray;
import java.text.BreakIterator;
import java.util.Locale;
import java.util.concurrent.*;

/** Paints the lists of numbers Rust sends, and measures words for it. */
final class Ink {
    private static final Typeface[] faces = new Typeface[8];
    static Context app;
    private static final SparseArray<Path> paths = new SparseArray<>();
    static float d;

    static float f(int i) { return Float.intBitsToFloat(i); }

    static Typeface face(int bits) {
        int w = bits & 0xffff, i = ((bits >> 16 & 1) != 0 ? 4 : 0) + Math.min(3, Math.max(0, w / 100 - 4));
        if (faces[i] == null) {
            faces[i] = i >= 4 ? Typeface.create(Typeface.MONOSPACE, w >= 600 ? Typeface.BOLD : Typeface.NORMAL)
                    : new Typeface.Builder(app.getAssets(), "ui.ttf").setFontVariationSettings("'wght' " + w).build();
        }
        return faces[i];
    }

    /** spaced-out letters never join up, as in chrome */
    static String extras(float ls, int bits) {
        boolean even = (bits >> 17 & 1) != 0;
        return ls != 0 ? even ? "'liga' 0, 'tnum'" : "'liga' 0" : even ? "'tnum'" : null;
    }

    static void style(Paint p, float size, float ls, int bits) {
        p.setTypeface(face(bits));
        p.setTextSize(size);
        p.setLetterSpacing(ls);
        p.setTextSkewX((bits >> 18 & 1) != 0 ? -.25f : 0);
        p.setFontFeatureSettings(extras(ls, bits));
    }

    private static TextPaint words() { return new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG | Paint.LINEAR_TEXT_FLAG); }

    private static final ThreadLocal<TextPaint> ruler = ThreadLocal.withInitial(Ink::words);

    /** runs: end, size, letter spacing, face. Answer: each letter's own width, or -1 - width where a line may end before it */
    static float[] rule(String s, float[] runs) {
        TextPaint p = ruler.get();
        float[] all = new float[s.length()];
        for (int i = 0, a = 0; i < runs.length; i += 4) {
            int b = (int) runs[i];
            style(p, runs[i + 1], runs[i + 2], Float.floatToRawIntBits(runs[i + 3]));
            p.setLetterSpacing(0); // Rust adds it: phones disagree about the ends
            float[] w = a == 0 && b == all.length ? all : new float[b - a];
            p.getTextWidths(s, a, b, w);
            if (w != all) System.arraycopy(w, 0, all, a, b - a);
            a = b;
        }
        // Rust knows the rules for plain letters; the rest of the world's are in here
        for (int i = 0; i < all.length; i++) if (s.charAt(i) > 127) {
            BreakIterator at = BreakIterator.getLineInstance(Locale.ENGLISH);
            at.setText(s);
            for (int b = at.next(); b != BreakIterator.DONE && b < all.length; b = at.next()) all[b] = -1 - all[b];
            break;
        }
        return all;
    }

    // ---- pictures ----

    private static final int ROOM = (int) Math.min(48 << 20, Runtime.getRuntime().maxMemory() / 6);
    private static final LruCache<String, Bitmap> kept = new LruCache<>(ROOM) {
        @Override protected int sizeOf(String k, Bitmap b) { return b.getAllocationByteCount(); }
    };
    private static final java.util.HashSet<String> asked = new java.util.HashSet<>();
    private static final ThreadPoolExecutor hands = new ThreadPoolExecutor(3, 3, 5, TimeUnit.SECONDS, new LinkedBlockingDeque<>());
    static { hands.allowCoreThreadTimeOut(true); }

    // pictures that came from the phone or were opened once: nowhere to fetch them from again
    private static final java.util.HashMap<String, Bitmap> held = new java.util.HashMap<>();
    static void trim() { kept.evictAll(); films.evictAll(); }
    static void drop(String url) { held.remove(url); films.remove(url); }
    static void put(String url, byte[] b) {
        hands.execute(() -> {
            Bitmap m = decode(b, 1600, url);
            Main.ui.post(() -> { if (m == null) Core.said("broken", url); else { held.put(url, m); Layer.repaint(); } });
        });
    }

    // moving pictures: the phone's drawing thread plays them on its own, and only while they are on the screen
    private static final LruCache<String, Drawable> films = new LruCache<>(24);

    static Bitmap decode(byte[] b, int side) { return decode(b, side, null); }
    private static Bitmap decode(byte[] b, int side, String film) {
        try {
            if (Build.VERSION.SDK_INT >= 28) {
                boolean[] moves = {false};
                ImageDecoder.Source from = ImageDecoder.createSource(java.nio.ByteBuffer.wrap(b));
                ImageDecoder.OnHeaderDecodedListener small = (dec, info, src) -> {
                    float k = (float) side / Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                    if (k < 1) dec.setTargetSize(Math.max(1, (int) (info.getSize().getWidth() * k)), Math.max(1, (int) (info.getSize().getHeight() * k)));
                    moves[0] = info.isAnimated();
                };
                Bitmap m = ImageDecoder.decodeBitmap(from, small);
                if (moves[0] && film != null) films.put(film, ImageDecoder.decodeDrawable(from, small));
                return m;
            }
        } catch (Exception e) { return null; }
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(b, 0, b.length, o);
        o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, Math.max(o.outWidth, o.outHeight) / side)));
        o.inJustDecodeBounds = false;
        return BitmapFactory.decodeByteArray(b, 0, b.length, o);
    }

    /** the picture if it is ready; otherwise fetches it and repaints */
    private static Bitmap picture(String url, float w, float h) {
        Bitmap b = kept.get(url);
        if (b == null) b = held.get(url);
        if (b != null || url.startsWith("blob:") || !asked.add(url)) return b;
        int side = (int) (Math.max(w, h) * 1.5f);
        hands.execute(() -> {
            byte[] raw = null;
            java.io.File f = new java.io.File(app.getCacheDir(), Integer.toHexString(url.hashCode()) + "i" + url.length());
            boolean keep = url.startsWith("/img/") || url.startsWith("/stickers/");
            try { if (keep && f.exists()) raw = java.nio.file.Files.readAllBytes(f.toPath()); } catch (Exception ignored) {}
            boolean had = raw != null;
            if (raw == null) raw = Core.fetch(url);
            Bitmap m = raw == null ? null : decode(raw, Math.max(256, side), url);
            if (m != null && keep && !had) try { java.nio.file.Files.write(f.toPath(), raw); } catch (Exception ignored) {}
            Main.ui.post(() -> {
                if (m == null) { Core.said("broken", url); return; }
                kept.put(url, m);
                asked.remove(url);
                Layer.repaint();
            });
        });
        return null;
    }

    // ---- painting ----

    private static final Paint box = new Paint(Paint.ANTI_ALIAS_FLAG), line = new Paint(Paint.ANTI_ALIAS_FLAG), pic = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private static final TextPaint pen = words();
    private static final Path hole = new Path();
    private static final Matrix fit = new Matrix();
    private static final RectF r = new RectF();
    static { line.setStyle(Paint.Style.STROKE); }

    private static Path icon(int i) {
        Path p = paths.get(i);
        if (p != null) return p;
        paths.put(i, p = new Path());
        float[] v = Core.icon(i);
        for (int k = 0; k < v.length; ) switch ((int) v[k++]) {
            case 0 -> p.moveTo(v[k++], v[k++]);
            case 1 -> p.lineTo(v[k++], v[k++]);
            case 2 -> p.cubicTo(v[k++], v[k++], v[k++], v[k++], v[k++], v[k++]);
            default -> p.close();
        }
        return p;
    }

    static final Rect near = new Rect(); // what is on the screen, and half a screen around it
    static boolean late; // some picture was too far off to bother with

    /** true when something in it turns, so it needs another go next frame */
    static boolean draw(Canvas c, int[] o, String[] s) {
        boolean again = false;
        for (int k = 0; k < o.length; ) switch (o[k++]) {
            case 1 -> {
                box.setColor(o[k + 5]);
                float q = f(o[k + 4]);
                if (q > 0) c.drawRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, q, box);
                else c.drawRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), box);
                k += 6;
            }
            case 2 -> {
                float q = f(o[k + 4]), w = f(o[k + 5]);
                line.setStrokeWidth(w); line.setColor(o[k + 6]);
                line.setPathEffect(o[k + 7] == 1 ? new DashPathEffect(new float[]{w * 3, w * 3}, 0) : null);
                c.drawRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, q, line);
                k += 8;
            }
            case 3 -> {
                float z = f(o[k + 3]), turn = f(o[k + 5]);
                int i = o[k];
                c.save();
                c.translate(f(o[k + 1]), f(o[k + 2]));
                c.scale(z / 24, z / 24);
                if (o[k + 6] == 1) { turn = (System.nanoTime() / 1000000 % 800) * .45f; again = true; }
                if (turn != 0) c.rotate(turn, 12, 12);
                if (i == 0) { box.setColor(o[k + 4]); c.drawPath(icon(0), box); } else {
                    line.setPathEffect(null); line.setStrokeWidth(f(o[k + 7])); line.setColor(o[k + 4]);
                    line.setStrokeCap(Paint.Cap.ROUND); line.setStrokeJoin(Paint.Join.ROUND);
                    c.drawPath(icon(i), line);
                    line.setStrokeCap(Paint.Cap.BUTT);
                }
                c.restore();
                k += 8;
            }
            case 4 -> {
                r.set(f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), f(o[k + 4]));
                if (!near.intersects((int) r.left, (int) r.top, (int) r.right, (int) r.bottom)) { late = true; k += 7; continue; }
                Bitmap b = picture(s[o[k]], r.width(), r.height());
                if (b != null) {
                    float x = r.width() / b.getWidth(), y = r.height() / b.getHeight(), z = o[k + 6] == 1 ? Math.max(x, y) : Math.min(x, y), q = f(o[k + 5]);
                    float w = b.getWidth() * z, h = b.getHeight() * z;
                    Drawable film = films.get(s[o[k]]);
                    if (film != null) {
                        c.save();
                        hole.rewind(); hole.addRoundRect(r, q, q, Path.Direction.CW); c.clipPath(hole);
                        film.setBounds(Math.round(r.centerX() - w / 2), Math.round(r.centerY() - h / 2), Math.round(r.centerX() + w / 2), Math.round(r.centerY() + h / 2));
                        film.draw(c);
                        if (film instanceof Animatable a) a.start();
                        c.restore();
                        k += 7;
                        continue;
                    }
                    fit.setScale(z, z);
                    fit.postTranslate(r.centerX() - w / 2, r.centerY() - h / 2);
                    BitmapShader sh = new BitmapShader(b, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
                    sh.setLocalMatrix(fit);
                    pic.setShader(sh);
                    if (o[k + 6] != 1) r.inset(Math.max(0, (r.width() - w) / 2), Math.max(0, (r.height() - h) / 2));
                    c.drawRoundRect(r, q, q, pic);
                }
                k += 7;
            }
            case 5 -> {
                style(pen, f(o[k + 5]), f(o[k + 6]), o[k + 7]);
                pen.setColor(o[k + 8]);
                float turn = f(o[k + 9]), x = f(o[k + 3]), y = f(o[k + 4]);
                if (turn != 0) { c.save(); c.rotate(turn, x + pen.measureText(s[o[k]]) / 2, y - f(o[k + 5]) * .35f); }
                c.drawText(s[o[k]], o[k + 1], o[k + 2], x, y, pen);
                if (turn != 0) c.restore();
                k += 10;
            }
            case 6 -> {
                // a line under words, with gaps where letters hang through it
                box.setColor(o[k + 4]);
                float t = f(o[k + 1]), b = f(o[k + 3]), x0 = f(o[k]), from = x0;
                style(pen, f(o[k + 9]), f(o[k + 10]), o[k + 11]);
                String w = s[o[k + 5]];
                float gap = b - t;
                for (int i = o[k + 6]; i < o[k + 7]; i++) {
                    char ch = w.charAt(i);
                    if ("gjpqy,;()[]{}|@Q".indexOf(ch) < 0) continue;
                    hole.rewind();
                    pen.getTextPath(w, i, i + 1, x0 + pen.measureText(w, o[k + 6], i), f(o[k + 8]), hole);
                    Path bar = new Path();
                    bar.addRect(x0 - 99, t - gap / 2, f(o[k + 2]) + 99, b + gap / 2, Path.Direction.CW);
                    if (!bar.op(hole, Path.Op.INTERSECT) || bar.isEmpty()) continue;
                    bar.computeBounds(r, true);
                    if (r.left - gap > from) c.drawRect(from, t, r.left - gap, b, box);
                    from = Math.max(from, r.right + gap);
                }
                if (from < f(o[k + 2])) c.drawRect(from, t, f(o[k + 2]), b, box);
                k += 12;
            }
            case 7 -> {
                c.save();
                float q = f(o[k + 4]);
                if (q > 0) {
                    hole.rewind();
                    hole.addRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, q, Path.Direction.CW);
                    c.clipPath(hole);
                } else c.clipRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]));
                k += 5;
            }
            case 8 -> c.restore();
            case 9 -> {
                float q = f(o[k++]);
                if (q < 0) { q = .75f + .25f * (float) Math.cos(System.nanoTime() / 1000000 % 2000 * Math.PI / 1000); again = true; }
                c.saveLayerAlpha(null, (int) (q * 255 + .5f));
            }
            case 10 -> {
                // tailwind's shadow-xs, -lg, -xl, -2xl: down, blur, strength
                float[] z = new float[][]{{1, 2, .08f}, {10, 15, .1f}, {20, 25, .1f}, {25, 50, .25f}}[o[k + 5] - 1];
                float q = f(o[k + 4]);
                box.setColor(Color.TRANSPARENT);
                box.setShadowLayer(Math.max(1, (z[1] * d / 2 - .5f) / .57735f), 0, z[0] * d, (int) (z[2] * 255) << 24);
                box.setColor(0xff000000);
                c.save();
                hole.rewind();
                hole.addRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, q, Path.Direction.CW);
                c.clipOutPath(hole);
                c.drawRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, q, box);
                c.restore();
                box.clearShadowLayer();
                k += 6;
            }
            case 11 -> {
                // corners that are not all alike, filled or drawn round
                float[] q = {f(o[k + 4]), f(o[k + 4]), f(o[k + 5]), f(o[k + 5]), f(o[k + 6]), f(o[k + 6]), f(o[k + 7]), f(o[k + 7])};
                float w = f(o[k + 8]);
                hole.rewind();
                hole.addRoundRect(f(o[k]), f(o[k + 1]), f(o[k + 2]), f(o[k + 3]), q, Path.Direction.CW);
                Paint p = w > 0 ? line : box;
                if (w > 0) { line.setPathEffect(null); line.setStrokeWidth(w); }
                p.setColor(o[k + 9]);
                c.drawPath(hole, p);
                k += 10;
            }
            case 12 -> {
                float z = f(o[k + 3]);
                c.save();
                c.translate(f(o[k + 1]), f(o[k + 2]));
                c.scale(z, z);
                if (o[k + 4] != 0) { box.setColor(o[k + 4]); c.drawPath(icon(o[k]), box); }
                if (o[k + 5] != 0) {
                    line.setPathEffect(null); line.setStrokeWidth(f(o[k + 6])); line.setColor(o[k + 5]);
                    line.setStrokeCap(Paint.Cap.ROUND); line.setStrokeJoin(Paint.Join.ROUND);
                    c.drawPath(icon(o[k]), line);
                    line.setStrokeCap(Paint.Cap.BUTT);
                }
                c.restore();
                k += 7;
            }
            default -> { return again; }
        }
        return again;
    }
}

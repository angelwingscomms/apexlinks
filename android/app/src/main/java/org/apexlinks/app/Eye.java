package org.apexlinks.app;

import android.content.Context;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.*;
import android.media.*;
import android.opengl.*;
import android.os.*;
import android.util.Range;
import android.util.Size;
import android.view.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.List;

/**
 * The camera of a call. Each picture stays on the graphics chip: it is turned upright and cut to
 * size once for the encoder and once for the small window, and only the packed bytes reach Rust.
 */
final class Eye {
    private static final int LONG = 960, SHORT = 544, FPS = 24; // the site asks for 540, but encoder chips want multiples of 16
    private static Handler h;
    private static int turn; // incremented to make answers from a closed camera arrive too late
    private static CameraDevice cam;
    private static SurfaceTexture film;
    private static boolean front;
    private static int cw, ch, sensor;

    private static EGLDisplay dpy;
    private static EGLContext ctx;
    private static EGLConfig cfg;
    private static EGLSurface none, pre, enc;
    private static Surface preview;
    private static int pw, ph, ew, eh;
    private static final float[] mat = new float[16];
    private static int uk, ut;

    private static MediaCodec codec;
    private static String mime = "";
    private static boolean half;
    private static int bits;
    private static long due;

    private static Handler h() {
        if (h == null) { HandlerThread t = new HandlerThread("eye"); t.start(); h = new Handler(t.getLooper()); }
        return h;
    }
    static void set(String m, boolean on, int b, boolean small) {
        h().post(() -> {
            try {
                if (!on) { close(); return; }
                if (cam == null && film == null) open();
                if (!m.equals(mime) || small != half) { mime = m; half = small; bits = b; encoder(); }
                else if (b != bits && codec != null) { bits = b; Bundle p = new Bundle(); p.putInt(MediaCodec.PARAMETER_KEY_VIDEO_BITRATE, b); codec.setParameters(p); }
            } catch (Exception e) { fail(e); }
        });
    }
    static void key() {
        h().post(() -> { if (codec != null) { Bundle p = new Bundle(); p.putInt(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0); codec.setParameters(p); } });
    }
    /** where our own small window is, or null when it is gone */
    static void show(Surface s, int w, int ht) {
        h().post(() -> { drop(pre); pre = null; if (preview != null) preview.release(); preview = s; pw = w; ph = ht; });
    }
    private static void fail(Exception e) {
        android.util.Log.e("apexlinks", "camera", e);
        close();
        Main.ui.post(() -> Core.said("eye", ""));
    }

    @SuppressWarnings("MissingPermission")
    private static void open() throws Exception {
        CameraManager m = (CameraManager) Ink.app.getSystemService(Context.CAMERA_SERVICE);
        String id = null;
        for (String i : m.getCameraIdList()) {
            Integer f = m.getCameraCharacteristics(i).get(CameraCharacteristics.LENS_FACING);
            front = f != null && f == CameraCharacteristics.LENS_FACING_FRONT;
            if (id == null || front) id = i;
            if (front) break;
        }
        if (id == null) throw new Exception("no camera");
        CameraCharacteristics c = m.getCameraCharacteristics(id);
        sensor = c.get(CameraCharacteristics.SENSOR_ORIENTATION);
        // the smallest size that still covers what is sent, nearest to its shape
        double best = 1e18;
        for (Size s : c.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP).getOutputSizes(SurfaceTexture.class)) {
            double bad = (double) s.getWidth() * s.getHeight() * (1 + 2 * Math.abs(s.getWidth() / (double) s.getHeight() - 16 / 9.)) * (s.getHeight() < 540 ? 1e6 / s.getHeight() : 1);
            if (bad < best) { best = bad; cw = s.getWidth(); ch = s.getHeight(); }
        }
        Range<Integer> rate = null;
        for (Range<Integer> r : c.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES))
            if (r.getUpper() >= FPS && (rate == null || r.getUpper() < rate.getUpper() || r.getUpper().equals(rate.getUpper()) && r.getLower() < rate.getLower())) rate = r;
        Range<Integer> fps = rate;
        film = new SurfaceTexture(painter());
        film.setDefaultBufferSize(cw, ch);
        film.setOnFrameAvailableListener(s -> { if (s == film) try { paint(); } catch (Exception e) { fail(e); } }, h);
        Surface in = new Surface(film);
        int mine = ++turn;
        m.openCamera(id, new CameraDevice.StateCallback() {
            @Override public void onOpened(CameraDevice d) {
                if (mine != turn) { d.close(); return; }
                cam = d;
                try {
                    CaptureRequest.Builder q = d.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
                    q.addTarget(in);
                    if (fps != null) q.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, fps);
                    d.createCaptureSession(List.of(in), new CameraCaptureSession.StateCallback() {
                        @Override public void onConfigured(CameraCaptureSession s) { if (mine == turn) try { s.setRepeatingRequest(q.build(), null, h); } catch (Exception e) { fail(e); } }
                        @Override public void onConfigureFailed(CameraCaptureSession s) { if (mine == turn) fail(new Exception("camera session")); }
                    }, h);
                } catch (Exception e) { fail(e); }
            }
            @Override public void onDisconnected(CameraDevice d) { d.close(); if (mine == turn) fail(new Exception("camera taken")); }
            @Override public void onError(CameraDevice d, int e) { d.close(); if (mine == turn) fail(new Exception("camera error " + e)); }
        }, h);
    }

    private static void close() {
        turn++;
        if (cam != null) cam.close();
        cam = null;
        mime = "";
        encoder();
        if (film != null) film.release();
        film = null;
        if (dpy != null) {
            drop(pre); drop(none);
            EGL14.eglMakeCurrent(dpy, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            EGL14.eglDestroyContext(dpy, ctx);
            EGL14.eglTerminate(dpy);
        }
        pre = none = null; dpy = null;
    }

    // ---- the encoder ----

    private static void encoder() {
        if (codec != null) codec.release();
        codec = null;
        drop(enc);
        enc = null;
        if (mime.isEmpty()) return;
        int k = half ? 2 : 1;
        ew = (tall() ? SHORT : LONG) / k; eh = (tall() ? LONG : SHORT) / k;
        for (int strict = 1; strict >= 0; strict--) try {
            MediaFormat f = MediaFormat.createVideoFormat(mime, ew, eh);
            f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            f.setInteger(MediaFormat.KEY_BIT_RATE, bits);
            f.setInteger(MediaFormat.KEY_FRAME_RATE, FPS);
            f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 3600); // whole pictures only when someone needs one
            if (strict == 1) { f.setInteger(MediaFormat.KEY_BITRATE_MODE, MediaCodecInfo.EncoderCapabilities.BITRATE_MODE_CBR); f.setInteger(MediaFormat.KEY_PRIORITY, 0); f.setInteger(MediaFormat.KEY_LATENCY, 1); }
            codec = MediaCodec.createEncoderByType(mime);
            codec.setCallback(new MediaCodec.Callback() {
                @Override public void onInputBufferAvailable(MediaCodec c, int i) {}
                @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat f) {}
                @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { if (c == codec) fail(e); }
                @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo n) {
                    if (c != codec) return;
                    byte[] b = new byte[n.size];
                    ByteBuffer o = c.getOutputBuffer(i);
                    o.position(n.offset);
                    o.get(b);
                    c.releaseOutputBuffer(i, false);
                    Core.eye(b, n.presentationTimeUs, n.flags);
                }
            }, h);
            codec.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            enc = window(codec.createInputSurface());
            codec.start();
            return;
        } catch (Exception e) {
            if (codec != null) codec.release();
            codec = null;
            if (strict == 0) fail(e);
        }
    }

    // ---- painting ----

    private static int screen() {
        return ((WindowManager) (Main.now == null ? Ink.app : Main.now).getSystemService(Context.WINDOW_SERVICE)).getDefaultDisplay().getRotation() * 90;
    }
    /** is the picture taller than wide, the way the phone is held now */
    private static boolean tall() { return (sensor + screen()) % 180 != 0; }

    private static int shader(int kind, String s) { int i = GLES20.glCreateShader(kind); GLES20.glShaderSource(i, s); GLES20.glCompileShader(i); return i; }

    /** a small workshop on the graphics chip; gives back the slot the camera paints into */
    private static int painter() {
        dpy = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        int[] v = new int[2];
        EGL14.eglInitialize(dpy, v, 0, v, 1);
        EGLConfig[] c = new EGLConfig[1];
        EGL14.eglChooseConfig(dpy, new int[]{EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, 0x3142 /* recordable */, 1, EGL14.EGL_NONE}, 0, c, 0, 1, v, 0);
        cfg = c[0];
        ctx = EGL14.eglCreateContext(dpy, cfg, EGL14.EGL_NO_CONTEXT, new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE}, 0);
        none = EGL14.eglCreatePbufferSurface(dpy, cfg, new int[]{EGL14.EGL_WIDTH, 1, EGL14.EGL_HEIGHT, 1, EGL14.EGL_NONE}, 0);
        EGL14.eglMakeCurrent(dpy, none, none, ctx);
        int p = GLES20.glCreateProgram();
        GLES20.glAttachShader(p, shader(GLES20.GL_VERTEX_SHADER, "attribute vec2 p;uniform vec4 k;uniform mat4 t;varying vec2 v;void main(){gl_Position=vec4(k.x*p.x+k.y*p.y,k.z*p.x+k.w*p.y,0.,1.);v=(t*vec4(p*.5+.5,0.,1.)).xy;}"));
        GLES20.glAttachShader(p, shader(GLES20.GL_FRAGMENT_SHADER, "#extension GL_OES_EGL_image_external:require\nprecision mediump float;uniform samplerExternalOES s;varying vec2 v;void main(){gl_FragColor=texture2D(s,v);}"));
        GLES20.glBindAttribLocation(p, 0, "p");
        GLES20.glLinkProgram(p);
        GLES20.glUseProgram(p);
        uk = GLES20.glGetUniformLocation(p, "k"); ut = GLES20.glGetUniformLocation(p, "t");
        FloatBuffer q = ByteBuffer.allocateDirect(32).order(ByteOrder.nativeOrder()).asFloatBuffer();
        q.put(new float[]{-1, -1, 1, -1, -1, 1, 1, 1}).position(0);
        GLES20.glVertexAttribPointer(0, 2, GLES20.GL_FLOAT, false, 0, q);
        GLES20.glEnableVertexAttribArray(0);
        GLES20.glGenTextures(1, v, 0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, v[0]);
        GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
        return v[0];
    }
    private static EGLSurface window(Surface s) { return EGL14.eglCreateWindowSurface(dpy, cfg, s, new int[]{EGL14.EGL_NONE}, 0); }
    private static void drop(EGLSurface s) {
        if (s == null || dpy == null) return;
        EGL14.eglMakeCurrent(dpy, none, none, ctx);
        EGL14.eglDestroySurface(dpy, s);
    }

    private static void paint() {
        EGL14.eglMakeCurrent(dpy, none, none, ctx);
        film.updateTexImage();
        film.getTransformMatrix(mat);
        if (preview != null && pre == null) pre = window(preview);
        if (pre != null) paint(pre, pw, ph, false, 0);
        if (codec == null) return;
        if ((ew < eh) != tall()) encoder(); // the phone was turned
        long t = film.getTimestamp();
        // cameras run at 30 or so; what is over 24 is not worth sending
        if (codec == null || t < due - 5_000_000) return;
        due = Math.max(due + 1_000_000_000 / FPS, t);
        // the front camera shows a mirror; everyone else must see us the right way round
        paint(enc, ew, eh, front, t);
    }
    private static void paint(EGLSurface to, int w, int ht, boolean flip, long when) {
        if (!EGL14.eglMakeCurrent(dpy, to, to, ctx)) return;
        GLES20.glViewport(0, 0, w, ht);
        boolean side = sensor % 180 != 0;
        double a = Math.toRadians(screen()), nw = side ? ch : cw, nh = side ? cw : ch;
        double rw = tall() ? Math.min(cw, ch) : Math.max(cw, ch), rh = tall() ? Math.max(cw, ch) : Math.min(cw, ch);
        double z = Math.max(w / rw, ht / rh), m = flip ? -1 : 1;
        GLES20.glUniform4f(uk, (float) (m * z * Math.cos(a) * nw / w), (float) (-m * z * Math.sin(a) * nh / w), (float) (z * Math.sin(a) * nw / ht), (float) (z * Math.cos(a) * nh / ht));
        GLES20.glUniformMatrix4fv(ut, 1, false, mat, 0);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        if (when != 0) EGLExt.eglPresentationTimeANDROID(dpy, to, when); else EGL14.eglSwapInterval(dpy, 0);
        EGL14.eglSwapBuffers(dpy, to);
    }
}

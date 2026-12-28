package org.apexlinks.app;

import android.app.*;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.graphics.*;
import android.media.*;
import android.media.audiofx.AcousticEchoCanceler;
import android.os.*;
import android.view.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** The ears, mouth and screens of a call. Rust decides who hears and sees what; the camera is in Eye. */
final class Call {
    private static final int RATE = 48000, STEP = 1920; // 20 ms
    private static volatile boolean live, talking;
    private static Ringtone bell;

    static void ring(boolean on) {
        if (bell != null) { bell.stop(); bell = null; }
        if (!on) return;
        bell = RingtoneManager.getRingtone(Ink.app, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE));
        if (bell != null) bell.play();
    }

    static void open() {
        live = true;
        Ink.app.startService(new Intent(Ink.app, Stay.class)); // the app is on the screen, so it may
        AudioManager am = (AudioManager) Ink.app.getSystemService(Context.AUDIO_SERVICE);
        am.setMode(AudioManager.MODE_IN_COMMUNICATION);
        am.requestAudioFocus(focus);
        speaker(am);
        new Thread(Call::ear, "ear").start();
        mic(true);
    }
    static void over() {
        ring(false);
        if (!live) return;
        live = false; talking = false;
        AudioManager am = (AudioManager) Ink.app.getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice(); else am.setSpeakerphoneOn(false);
        am.setMode(AudioManager.MODE_NORMAL);
        am.abandonAudioFocusRequest(focus);
        Ink.app.stopService(new Intent(Ink.app, Stay.class));
    }
    private static final AudioAttributes voice = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    private static final AudioFocusRequest focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(voice).build();

    /** a headset if there is one, else the loud speaker, as the site sounds in a browser */
    private static void speaker(AudioManager am) {
        List<Integer> best = List.of(AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET, 26 /* BLE */, AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BUILTIN_SPEAKER);
        if (Build.VERSION.SDK_INT >= 31) {
            am.getAvailableCommunicationDevices().stream().filter(d -> best.contains(d.getType())).min(Comparator.comparingInt(d -> best.indexOf(d.getType()))).ifPresent(am::setCommunicationDevice);
            return;
        }
        boolean worn = false;
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) worn |= best.indexOf(d.getType()) >= 0 && best.indexOf(d.getType()) < 5;
        am.setSpeakerphoneOn(!worn);
    }

    private static void ear() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO);
        AudioTrack t = new AudioTrack.Builder().setAudioAttributes(voice).setPerformanceMode(AudioTrack.PERFORMANCE_MODE_LOW_LATENCY)
            .setAudioFormat(new AudioFormat.Builder().setSampleRate(RATE).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
            .setBufferSizeInBytes(Math.max(STEP * 2, AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT))).build();
        ByteBuffer b = ByteBuffer.allocateDirect(STEP).order(ByteOrder.nativeOrder());
        t.play();
        while (live) {
            Core.ear(b);
            b.clear();
            if (t.write(b, STEP, AudioTrack.WRITE_BLOCKING) < 0) break;
        }
        t.release();
    }

    /** a muted microphone is switched off, not listened to and thrown away */
    static void mic(boolean on) {
        if (on == talking) return;
        talking = on;
        if (on) new Thread(Call::mouth, "mouth").start();
    }
    @SuppressWarnings("MissingPermission")
    private static void mouth() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO);
        AudioRecord r = new AudioRecord(MediaRecorder.AudioSource.VOICE_COMMUNICATION, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT,
            Math.max(STEP * 2, AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)));
        AcousticEchoCanceler echo = AcousticEchoCanceler.isAvailable() ? AcousticEchoCanceler.create(r.getAudioSessionId()) : null;
        if (echo != null) echo.setEnabled(true);
        ByteBuffer b = ByteBuffer.allocateDirect(STEP).order(ByteOrder.nativeOrder());
        try {
            r.startRecording();
            while (live && talking) {
                int n = r.read(b, STEP, AudioRecord.READ_BLOCKING);
                if (n < 0) break;
                if (n == STEP) Core.mouth(b);
            }
        } catch (IllegalStateException e) { Main.toast("the microphone is already in use by another app."); }
        r.release();
        if (echo != null) echo.release();
    }

    /** Android stops the microphone of an app that is out of sight unless it shows a notice like this */
    public static final class Stay extends Service {
        @Override public IBinder onBind(Intent i) { return null; }
        @Override public int onStartCommand(Intent i, int f, int id) {
            NotificationManager m = getSystemService(NotificationManager.class);
            m.createNotificationChannel(new NotificationChannel("call", "calls", NotificationManager.IMPORTANCE_LOW));
            Notification n = new Notification.Builder(this, "call").setSmallIcon(R.drawable.ic_mark).setContentTitle("in a call").setOngoing(true).setUsesChronometer(true)
                .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, Main.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE)).build();
            if (Build.VERSION.SDK_INT >= 30) {
                boolean cam = checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                startForeground(2, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE | (cam ? ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA : 0));
            } else startForeground(2, n);
            return START_NOT_STICKY;
        }
    }

    // ---- pictures ----

    private static final Map<String, Tile> tiles = new ConcurrentHashMap<>();
    private static Handler work; // unpacking happens off the screen's thread

    /** the screens on this sheet: x, y, w, h and corner of each */
    static void windows(Layer.Body body, String[] w, int from, int[] n, int k) {
        Set<Tile> keep = new HashSet<>();
        for (int i = from; i < w.length; i++, k += 5) {
            Tile t = tiles.get(w[i]);
            if (t == null || t.body != body) {
                if (t != null) t.body.removeView(t);
                tiles.put(w[i], t = new Tile(body, w[i]));
                body.addView(t, 0); // names and small windows float above it
            }
            keep.add(t);
            Rect r = (Rect) t.getTag();
            r.set(n[k], n[k + 1], n[k + 2], n[k + 3]);
            t.corner = n[k + 4];
            t.invalidateOutline();
            t.fit();
        }
        for (Tile t : tiles.values()) if (t.body == body && !keep.contains(t)) { body.removeView(t); tiles.remove(t.who, t); }
    }

    static boolean frame(String who, byte[] b, long us, int flags, int turn) {
        Tile t = tiles.get(who);
        return t != null && t.take(b, us, flags, turn);
    }

    /** one person's moving picture, or our own camera under the name "me" */
    private static final class Tile extends TextureView implements TextureView.SurfaceTextureListener {
        final Layer.Body body;
        final String who;
        int corner;
        private final boolean me;
        private Surface out;
        private MediaCodec dec;
        private boolean vp8, wait = true;
        private int turn, vw, vh;
        private final ArrayDeque<Object[]> in = new ArrayDeque<>();
        private final ArrayDeque<Integer> free = new ArrayDeque<>();
        private long seen;

        Tile(Layer.Body b, String who) {
            super(b.getContext());
            body = b; this.who = who; me = who.equals("me");
            setTag(new Rect());
            setOpaque(false); setAlpha(0); setKeepScreenOn(true);
            setSurfaceTextureListener(this);
            setClipToOutline(true);
            setOutlineProvider(new ViewOutlineProvider() { public void getOutline(View v, Outline o) { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), corner); } });
        }

        @Override public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) {
            if (me) { Eye.show(new Surface(s), w, h); return; }
            synchronized (this) { out = new Surface(s); }
            fit();
        }
        @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) { if (me) Eye.show(new Surface(s), w, h); else fit(); }
        @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s) {
            if (me) Eye.show(null, 0, 0);
            else synchronized (this) { stop(); if (out != null) out.release(); out = null; }
            return true;
        }
        @Override public void onSurfaceTextureUpdated(SurfaceTexture s) {
            boolean idle = seen == 0;
            seen = SystemClock.uptimeMillis();
            if (idle) { setAlpha(1); Main.ui.postDelayed(this::look, 2500); }
        }
        /** when pictures stop coming, the letter behind shows again */
        private void look() {
            if (SystemClock.uptimeMillis() - seen < 2500) Main.ui.postDelayed(this::look, 2500); else { setAlpha(0); seen = 0; }
        }

        /** flags: 1 stands on its own, 2 something before it went missing, 4 vp8. True asks for a whole picture */
        synchronized boolean take(byte[] b, long us, int flags, int turn) {
            if (out == null) return false;
            if ((flags & 2) != 0 || in.size() > 30) { wait = true; in.clear(); }
            if ((flags & 1) != 0) wait = false;
            if (wait) return true;
            try {
                if (dec == null || vp8 != ((flags & 4) != 0)) start((flags & 4) != 0);
                if (turn != this.turn) { this.turn = turn; Main.ui.post(this::fit); }
                in.add(new Object[]{b, us});
                feed();
            } catch (Exception e) { stop(); }
            return false;
        }
        private void start(boolean v) throws Exception {
            stop();
            wait = false; vp8 = v;
            if (work == null) { HandlerThread t = new HandlerThread("pictures"); t.start(); work = new Handler(t.getLooper()); }
            MediaFormat f = MediaFormat.createVideoFormat(v ? MediaFormat.MIMETYPE_VIDEO_VP8 : MediaFormat.MIMETYPE_VIDEO_AVC, 960, 544);
            f.setInteger(MediaFormat.KEY_MAX_WIDTH, 1280); f.setInteger(MediaFormat.KEY_MAX_HEIGHT, 1280);
            if (Build.VERSION.SDK_INT >= 30) f.setInteger(MediaFormat.KEY_LOW_LATENCY, 1);
            dec = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME));
            dec.setCallback(new MediaCodec.Callback() {
                @Override public void onInputBufferAvailable(MediaCodec c, int i) { synchronized (Tile.this) { if (c != dec) return; free.add(i); feed(); } }
                @Override public void onOutputBufferAvailable(MediaCodec c, int i, MediaCodec.BufferInfo n) { synchronized (Tile.this) { if (c == dec) c.releaseOutputBuffer(i, true); } }
                @Override public void onError(MediaCodec c, MediaCodec.CodecException e) { synchronized (Tile.this) { if (c == dec) stop(); } }
                @Override public void onOutputFormatChanged(MediaCodec c, MediaFormat m) {
                    boolean cut = m.containsKey("crop-right");
                    vw = cut ? m.getInteger("crop-right") - m.getInteger("crop-left") + 1 : m.getInteger(MediaFormat.KEY_WIDTH);
                    vh = cut ? m.getInteger("crop-bottom") - m.getInteger("crop-top") + 1 : m.getInteger(MediaFormat.KEY_HEIGHT);
                    Main.ui.post(Tile.this::fit);
                }
            }, work);
            dec.configure(f, out, null, 0);
            dec.start();
        }
        private void feed() {
            while (!in.isEmpty() && !free.isEmpty()) {
                int i = free.poll();
                Object[] o = in.poll();
                byte[] b = (byte[]) o[0];
                dec.getInputBuffer(i).put(b);
                dec.queueInputBuffer(i, 0, b.length, (long) o[1], 0);
            }
        }
        private void stop() {
            if (dec != null) dec.release();
            dec = null; wait = true;
            in.clear(); free.clear();
        }

        /** fills the tile, cutting what sticks out, the right way up */
        void fit() {
            float w = getWidth(), h = getHeight();
            if (me || vw == 0 || w == 0) return;
            boolean side = turn % 180 != 0;
            float s = Math.max(w / (side ? vh : vw), h / (side ? vw : vh));
            Matrix m = new Matrix();
            m.postTranslate(-w / 2, -h / 2);
            m.postScale(vw * s / w, vh * s / h);
            m.postRotate(turn);
            m.postTranslate(w / 2, h / 2);
            setTransform(m);
        }

        private float dx, dy;
        @SuppressWarnings("ClickableViewAccessibility")
        @Override public boolean onTouchEvent(MotionEvent e) {
            if (!me) return false;
            View sheet = (View) body.getParent();
            if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { dx = e.getRawX() - sheet.getTranslationX(); dy = e.getRawY() - sheet.getTranslationY(); }
            else if (e.getActionMasked() == MotionEvent.ACTION_MOVE) { sheet.setTranslationX(e.getRawX() - dx); sheet.setTranslationY(e.getRawY() - dy); }
            return true;
        }
    }
}

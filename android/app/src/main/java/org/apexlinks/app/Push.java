package org.apexlinks.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.*;

/**
 * Alerts with the app closed. Play services takes the site's own web push key, so no Google code,
 * project or server of ours is involved. A phone without Google can use a UnifiedPush app instead.
 */
public class Push extends BroadcastReceiver {
    private static final String GMS = "com.google.android.gms", UP = "org.unifiedpush.android.", TO = "https://fcm.googleapis.com/fcm/send/";
    private static final String ON = "org.apexlinks.app.";

    private static NotificationManager board() { return (NotificationManager) Ink.app.getSystemService(Context.NOTIFICATION_SERVICE); }
    private static SharedPreferences kept() { return Ink.app.getSharedPreferences("push", 0); }
    private static boolean google() {
        try { return Ink.app.getPackageManager().getApplicationInfo(GMS, 0).enabled; } catch (PackageManager.NameNotFoundException e) { return false; }
    }
    /** an installed app that carries pushes, or null */
    private static String carrier() {
        for (var r : Ink.app.getPackageManager().queryBroadcastReceivers(new Intent(UP + "distributor.REGISTER"), 0)) return r.activityInfo.packageName;
        return null;
    }

    /** 1 off, 2 on, 3 blocked, 4 not possible here */
    static int state() {
        if (!google() && carrier() == null) return 4;
        boolean may = Build.VERSION.SDK_INT < 33 || Ink.app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        if (may) return board().areNotificationsEnabled() ? 2 : 3;
        return kept().getBoolean("no", false) && Main.now != null && !Main.now.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? 3 : 1;
    }

    static void on(String key) {
        Runnable go = () -> { if (!board().areNotificationsEnabled()) say(""); else if (google()) ask(key, false); else other(key); };
        if (Build.VERSION.SDK_INT < 33) go.run();
        else Main.may(new String[]{Manifest.permission.POST_NOTIFICATIONS}, go, () -> { kept().edit().putBoolean("no", true).apply(); say(""); });
    }
    static void off() {
        String key = kept().getString("key", ""), app = kept().getString("app", "");
        if (!app.isEmpty()) Ink.app.sendBroadcast(new Intent(UP + "distributor.UNREGISTER").setPackage(app).putExtra("token", kept().getString("token", "")));
        else if (!key.isEmpty()) ask(key, true);
        kept().edit().clear().apply();
        board().cancelAll();
    }
    private static void say(String to) { Main.ui.post(() -> Core.said("push", to)); }

    /** ask Play services for an address the site can send to */
    private static void ask(String key, boolean stop) {
        kept().edit().putString("key", key).apply();
        boolean[] done = {stop};
        java.util.function.Consumer<String> end = to -> { if (!done[0]) { done[0] = true; say(to); } };
        ServiceConnection line = new ServiceConnection() {
            public void onServiceConnected(ComponentName n, IBinder b) {
                Bundle w = new Bundle(), all = new Bundle();
                for (String[] kv : new String[][]{{"scope", "GCM"}, {"sender", key}, {"subscription", key}, {"X-subscription", key}, {"subtype", "wp:https://apexlinks.org/#a"}, {"X-subtype", "wp:https://apexlinks.org/#a"}, {"kid", "0:a"}}) w.putString(kv[0], kv[1]);
                if (stop) w.putString("delete", "1");
                all.putBoolean("oneWay", false); all.putString("pkg", Ink.app.getPackageName()); all.putBundle("data", w);
                Message m = Message.obtain(null, 1, 1, 0);
                m.setData(all);
                ServiceConnection me = this;
                m.replyTo = new Messenger(new Handler(Looper.getMainLooper()) {
                    @Override public void handleMessage(Message r) {
                        Bundle d = r.getData().getBundle("data");
                        String id = d == null ? null : d.getString("registration_id");
                        // it comes back as "0:a:address"
                        end.accept(id == null || id.split(":", 3).length < 3 ? "" : TO + id.split(":", 3)[2]);
                        try { Ink.app.unbindService(me); } catch (IllegalArgumentException ignored) {}
                    }
                });
                try { new Messenger(b).send(m); } catch (RemoteException e) { end.accept(""); }
            }
            public void onServiceDisconnected(ComponentName n) {}
            @Override public void onNullBinding(ComponentName n) { end.accept(""); }
        };
        if (!Ink.app.bindService(new Intent("com.google.android.c2dm.intent.REGISTER").setPackage(GMS), line, Context.BIND_AUTO_CREATE)) end.accept("");
        Main.ui.postDelayed(() -> end.accept(""), 15_000);
    }
    private static void other(String key) {
        String app = carrier(), token = kept().getString("token", java.util.UUID.randomUUID().toString());
        kept().edit().putString("app", app).putString("token", token).apply();
        Ink.app.sendBroadcast(new Intent(UP + "distributor.REGISTER").setPackage(app).putExtra("token", token).putExtra("vapid", key)
                .putExtra("message", "apexlinks messages").putExtra("pi", PendingIntent.getBroadcast(Ink.app, 0, new Intent(), PendingIntent.FLAG_IMMUTABLE)));
    }

    /** what a UnifiedPush app sends us. Open to any app, so each one must know the token */
    public static final class Up extends Push {
        @Override public void onReceive(Context c, Intent i) {
            Main.boot(c);
            String t = i.getStringExtra("token"), mine = kept().getString("token", null);
            if (mine == null || !mine.equals(t) || i.getAction() == null) return;
            switch (i.getAction().substring(i.getAction().lastIndexOf('.') + 1)) {
                case "NEW_ENDPOINT" -> say(i.getStringExtra("endpoint"));
                case "REGISTRATION_FAILED" -> say("");
                case "MESSAGE" -> {
                    show(i.getByteArrayExtra("bytesMessage"));
                    c.sendBroadcast(new Intent(UP + "distributor.MESSAGE_ACK").setPackage(kept().getString("app", "")).putExtra("token", mine).putExtra("id", i.getStringExtra("id")));
                }
            }
        }
    }

    @Override public void onReceive(Context c, Intent i) {
        Main.boot(c);
        String what = i.getAction() == null ? "" : i.getAction();
        if (what.endsWith("c2dm.intent.RECEIVE")) { show(i.getByteArrayExtra("rawData")); if (isOrderedBroadcast()) setResultCode(-1); return; }
        if (!what.startsWith(ON)) return;
        String[] p = i.getStringArrayExtra("p");
        Bundle typed = RemoteInput.getResultsFromIntent(i);
        String text = typed == null || typed.getCharSequence("t") == null ? "" : typed.getCharSequence("t").toString().trim();
        shut(p[3]);
        PendingResult wait = goAsync();
        new Thread(() -> { Core.pressed(p[3], p[6], p[5], text); wait.finish(); }).start();
    }

    static void shut(String conv) { board().cancel("x2:" + conv, 1); }

    /** p: title, words, link, conversation, picture, who to answer, r or u, time, unread */
    final void show(byte[] raw) {
        String[] p = raw == null ? null : Core.pushed(raw);
        if (p == null) return;
        Context c = Ink.app;
        board().createNotificationChannel(new NotificationChannel("m", "messages", NotificationManager.IMPORTANCE_HIGH));
        int fixed = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE, id = p[3].hashCode();
        Notification.Builder n = new Notification.Builder(c, "m").setSmallIcon(R.drawable.ic_mark).setColor(0xff2b4a9e).setContentTitle(p[0]).setContentText(p[1])
                .setStyle(new Notification.BigTextStyle().bigText(p[1])).setAutoCancel(true).setCategory(Notification.CATEGORY_MESSAGE).setNumber(Integer.parseInt(p[8]))
                .setContentIntent(PendingIntent.getActivity(c, id, new Intent(Intent.ACTION_VIEW, Uri.parse("https://apexlinks.org" + p[2]), c, Main.class), fixed));
        long at = Long.parseLong(p[7]);
        if (at > 0) n.setWhen(at).setShowWhen(true);
        if (!p[3].isEmpty()) {
            Intent read = new Intent(ON + "read", null, c, Push.class).putExtra("p", p), reply = new Intent(ON + "reply", null, c, Push.class).putExtra("p", p);
            int open = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            if (!p[5].isEmpty()) n.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_mark), "Reply", PendingIntent.getBroadcast(c, id, reply, open))
                    .addRemoteInput(new RemoteInput.Builder("t").setLabel("Type a message…").build()).setAllowGeneratedReplies(true).build());
            n.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_mark), "Mark read", PendingIntent.getBroadcast(c, id, read, fixed)).build());
        }
        String tag = p[3].isEmpty() ? null : "x2:" + p[3];
        board().notify(tag, 1, n.build());
        if (p[4].isEmpty()) return;
        // the picture follows when it has loaded
        PendingResult wait = goAsync();
        new Thread(() -> {
            byte[] b = Core.fetch(p[4]);
            Bitmap m = b == null ? null : Ink.decode(b, 900);
            if (m != null) board().notify(tag, 1, n.setStyle(new Notification.BigPictureStyle().bigPicture(m).setSummaryText(p[1])).setLargeIcon(m).setOnlyAlertOnce(true).build());
            wait.finish();
        }).start();
    }
}

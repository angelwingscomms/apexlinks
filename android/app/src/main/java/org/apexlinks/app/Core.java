package org.apexlinks.app;

/** the doors into Rust (core/src/java.rs) */
final class Core {
    static { System.loadLibrary("apexlinks"); }

    static native void start(Class<?> up, String dir);
    static native void open(String link, float d, float w, float h, float t, float r, float b, float l, boolean light);
    static native void size(float d, float w, float h, float t, float r, float b, float l, boolean light);
    static native int tap(int layer, float x, float y, boolean hold, int ox, int oy);
    static native boolean back();
    static native void drain();
    static native void timer(int id);
    static native void typed(String key, String value);
    static native void enter(String key);
    static native void focus(String key, boolean on);
    static native void visible(boolean on);
    static native void scrolled(int y, int max);
    static native void said(String key, String value);
    static native void picked(String what, String name, String type, byte[] data);
    static native String[] pushed(byte[] locked);
    static native void pressed(String conv, String kind, String to, String text);
    static native float[] icon(int i);
    static native byte[] fetch(String url);
    static native void mouth(java.nio.ByteBuffer sound);
    static native void ear(java.nio.ByteBuffer sound);
    static native void eye(byte[] picture, long us, int flags);
}

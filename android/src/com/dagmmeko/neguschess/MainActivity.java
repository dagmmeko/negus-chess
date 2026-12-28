package com.dagmmeko.neguschess;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;

/** The whole game ships inside the app and is served to a WebView from its assets, so it plays with no connection.
 *  Only a game with a friend online talks to the internet, and only to the room on the game's own site. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", START = "https://" + HOST + "/index.html", SITE = "negus-chess.vercel.app";
    private static final int NIGHT = 0xFF14152F;
    private WebView web;
    private FrameLayout frame;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        drawBehindCutout();
        frame = new FrameLayout(this);
        frame.setBackgroundColor(NIGHT);
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                int[] c = cutout(in);
                v.setPadding(Math.max(c[0], in.getSystemWindowInsetLeft()), Math.max(c[1], in.getSystemWindowInsetTop()),
                        Math.max(c[2], in.getSystemWindowInsetRight()), Math.max(c[3], in.getSystemWindowInsetBottom()));
                return in.consumeSystemWindowInsets();
            }
        });
        setContentView(frame);
        openGame(START + gameLink(getIntent()));
        listenForBack();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void openGame(String url) {
        web = new WebView(this);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "NegusApp");
        web.setWebViewClient(new Client());
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(url);
    }

    private class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("data".equals(u.getScheme()) || "blob".equals(u.getScheme())) return null;
            String p = u.getPath();
            if (SITE.equals(u.getHost()) && "https".equals(u.getScheme()) && "/api/room".equals(p)) return null; // the only address outside the app
            if (HOST.equals(u.getHost()) && p != null) try {
                if (p.equals("/")) p = "/index.html";
                return new WebResourceResponse(type(p), text(p) ? "utf-8" : null, getAssets().open("www" + p));
            } catch (IOException e) { /* not in the app: answered below */ }
            WebResourceResponse q = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            q.setStatusCodeAndReasonPhrase(404, "Not Found");
            return q;
        }
        @SuppressWarnings("deprecation")
        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
            if (HOST.equals(Uri.parse(url).getHost())) return false;
            open(url);
            return true;
        }
        // the system may stop the page to free memory: start it again instead of closing the app
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v != web) return true;
            frame.removeView(web);
            web.destroy();
            openGame(START);
            return true;
        }
    }

    private static boolean text(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".txt") || p.endsWith(".webmanifest"); }
    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        return "text/plain";
    }

    /** What the page can ask the phone to do. */
    private class Bridge {
        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); } catch (RuntimeException e) { /* nothing on this phone can share */ }
            } });
        }
    }

    private void open(String url) { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (RuntimeException e) { /* no browser */ } }

    /** "#g=CODE" from a friend's invite, or nothing. Only the letters a code can hold are let through. */
    private static String gameLink(Intent i) {
        String f = i == null || i.getData() == null ? null : i.getData().getEncodedFragment();
        return f != null && f.matches("g=[A-Za-z0-9]{6}") ? "#" + f : "";
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String g = gameLink(i);
        if (!g.isEmpty()) web.evaluateJavascript("location.hash='" + g.substring(1) + "'", null);
    }

    // ---- back: the page closes what is open first; when it has nothing left to close, the app steps aside
    private void back() {
        web.evaluateJavascript("self.goBack?String(goBack()):'false'", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (v == null || !v.contains("true")) moveTaskToBack(true); }
        });
    }
    @Override public void onBackPressed() { back(); }
    private void listenForBack() { // Android 13 and later deliver back through a callback
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            Class<?> cb = Class.forName("android.window.OnBackInvokedCallback"), ds = Class.forName("android.window.OnBackInvokedDispatcher");
            Object proxy = Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[]{cb}, new InvocationHandler() {
                @Override public Object invoke(Object p, Method m, Object[] a) {
                    if (m.getName().equals("onBackInvoked")) { back(); return null; }
                    if (m.getName().equals("hashCode")) return System.identityHashCode(p);
                    if (m.getName().equals("equals")) return p == a[0];
                    if (m.getName().equals("toString")) return "back";
                    return null;
                }
            });
            ds.getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this), 0, proxy);
        } catch (ReflectiveOperationException e) { /* onBackPressed still works */ }
    }

    // ---- full screen, clear of the camera cut-out
    private void drawBehindCutout() {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, Build.VERSION.SDK_INT >= 30 ? 3 : 1);
            getWindow().setAttributes(p);
        } catch (ReflectiveOperationException e) { /* the system default is fine */ }
    }
    private static int[] cutout(WindowInsets in) {
        int[] r = new int[4];
        if (Build.VERSION.SDK_INT >= 28) try {
            Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
            if (c != null) { String[] n = {"Left", "Top", "Right", "Bottom"}; for (int i = 0; i < 4; i++) r[i] = (Integer) c.getClass().getMethod("getSafeInset" + n[i]).invoke(c); }
        } catch (ReflectiveOperationException e) { /* no cut-out information */ }
        return r;
    }
    private void fullScreen() {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        if (Build.VERSION.SDK_INT >= 30) try {
            Object c = View.class.getMethod("getWindowInsetsController").invoke(d);
            if (c != null) {
                Class<?> k = Class.forName("android.view.WindowInsetsController");
                k.getMethod("setSystemBarsBehavior", int.class).invoke(c, 2);
                k.getMethod("hide", int.class).invoke(c, (Integer) Class.forName("android.view.WindowInsets$Type").getMethod("systemBars").invoke(null));
            }
        } catch (ReflectiveOperationException e) { /* the flags above still apply */ }
    }
    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }

    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
    @Override protected void onDestroy() { frame.removeAllViews(); web.destroy(); super.onDestroy(); }
}

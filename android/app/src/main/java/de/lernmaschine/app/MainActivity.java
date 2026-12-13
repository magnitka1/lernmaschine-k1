package de.lernmaschine.app;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/**
 * Lernmaschine: zeigt ausschließlich die eigene Lern-Seite an.
 * Jede Adresse außerhalb von START wird blockiert, damit die App
 * kein freier Browser ist.
 */
public class MainActivity extends Activity {

    private static final String HOST = "magnitka1.github.io";
    private static final String PREFIX = "/lernmaschine-k1/";
    private static final String START = "https://" + HOST + PREFIX;
    private static final int REQ_CAMERA = 1;

    private WebView web;
    private TextToSpeech tts;
    private PermissionRequest pendingCamera;

    static boolean allowed(Uri u) {
        if (u == null) return false;
        String path = u.getPath();
        return "https".equals(u.getScheme())
                && HOST.equalsIgnoreCase(u.getHost())
                && u.getPort() == -1
                && path != null
                && (path.startsWith(PREFIX) || path.equals("/lernmaschine-k1"));
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(false);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setSupportZoom(false);

        tts = new TextToSpeech(this, status -> { });
        web.addJavascriptInterface(new Bridge(), "LMNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                // true = nicht laden. Fremde Adressen werden einfach ignoriert.
                return !allowed(req.getUrl());
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) {
                    view.loadDataWithBaseURL(null,
                            "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                            + "<body style='font:18px system-ui,sans-serif;padding:40px 24px;color:#333;background:#f6f4ef'>"
                            + "<h2>Keine Verbindung</h2><p>Beim ersten Start braucht die Lernmaschine Internet. "
                            + "Danach funktionieren geöffnete Inhalte auch offline.</p>"
                            + "<p><a style='color:#24443a;font-weight:bold' href='" + START + "'>Noch einmal versuchen</a></p>"
                            + "</body></html>", "text/html", "utf-8", null);
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest req) {
                boolean camOnly = true;
                for (String r : req.getResources()) {
                    if (!PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) camOnly = false;
                }
                if (!camOnly || !allowed(req.getOrigin())) { req.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    req.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pendingCamera = req;
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                }
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(START);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (code != REQ_CAMERA || pendingCamera == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            pendingCamera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            pendingCamera.deny();
        }
        pendingCamera = null;
    }

    /** Ersatz für die Browser-Sprachausgabe, die es in WebViews nicht gibt. */
    private class Bridge {
        @JavascriptInterface
        public void speak(String text, String lang, float rate) {
            runOnUiThread(() -> {
                if (tts == null || text == null) return;
                if (lang != null && !lang.isEmpty()) tts.setLanguage(Locale.forLanguageTag(lang));
                tts.setSpeechRate(rate > 0 ? rate : 1f);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "lm");
            });
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() { web.onPause(); super.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }
}

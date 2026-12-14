package app.graphite.fieldatlas;

import android.app.*;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

public class Main extends Activity {
 ValueCallback<Uri[]> pending;
 WebView webView;
 final ExecutorService pool = Executors.newCachedThreadPool();

 public class AtlasBridge {
  @JavascriptInterface
  public void fetchAsync(final String reqId, final String urlStr, final String method) {
   pool.execute(new Runnable() {
    public void run() {
     JSONObject out = new JSONObject();
     HttpURLConnection conn = null;
     try {
      URL u = new URL(urlStr);
      if (!"https".equalsIgnoreCase(u.getProtocol())) {
       throw new SecurityException("HTTPS only");
      }
      conn = (HttpURLConnection) u.openConnection();
      conn.setRequestMethod(method != null && method.length() > 0 ? method : "GET");
      conn.setConnectTimeout(5500);
      conn.setReadTimeout(7500);
      conn.setInstanceFollowRedirects(true);
      conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36");
      conn.setRequestProperty("Accept", "application/json, text/html, */*;q=0.8");
      int code = conn.getResponseCode();
      out.put("ok", code >= 200 && code < 400);
      out.put("status", code);
      out.put("finalUrl", conn.getURL().toString());
      if (!"HEAD".equalsIgnoreCase(method)) {
       InputStream is = code >= 400 ? conn.getErrorStream() : conn.getInputStream();
       if (is != null) {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] tmp = new byte[4096];
        int n;
        int total = 0;
        while ((n = is.read(tmp)) != -1 && total < 65536) {
         buf.write(tmp, 0, n);
         total += n;
        }
        is.close();
        out.put("body", buf.toString("UTF-8"));
       } else {
        out.put("body", "");
       }
      }
     } catch (Exception e) {
      try {
       out.put("ok", false);
       out.put("status", 0);
       out.put("error", e.getClass().getSimpleName() + ": " + e.getMessage());
      } catch (Exception ignored) {}
     } finally {
      if (conn != null) conn.disconnect();
     }
     final String payload = JSONObject.quote(out.toString());
     final String idQuoted = JSONObject.quote(reqId);
     if (webView != null) {
      webView.post(new Runnable() {
       public void run() {
        webView.evaluateJavascript("window.__atlasCb && window.__atlasCb(" + idQuoted + "," + payload + ");", null);
       }
      });
     }
    }
   });
  }
 }

 public void onCreate(android.os.Bundle state) {
  super.onCreate(state);
  webView = new WebView(this);
  setContentView(webView);
  getWindow().setStatusBarColor(0xff141516);
  webView.setBackgroundColor(0xff141516);
  webView.getSettings().setJavaScriptEnabled(true);
  webView.getSettings().setDomStorageEnabled(true);
  webView.getSettings().setAllowFileAccess(false);
  webView.addJavascriptInterface(new AtlasBridge(), "AtlasBridge");
  webView.setWebViewClient(new WebViewClient() {
   public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
    Uri u = r.getUrl();
    if (!"atlas.invalid".equals(u.getHost())) return null;
    String name = u.getLastPathSegment();
    String mime = "text/html";
    if (name != null) {
     if (name.endsWith(".js")) mime = "application/javascript";
     else if (name.endsWith(".css")) mime = "text/css";
     else if (name.endsWith(".json")) mime = "application/json";
    }
    try {
     return new WebResourceResponse(mime, "UTF-8", getAssets().open(name));
    } catch (Exception e) {
     return new WebResourceResponse("text/plain", "UTF-8", null);
    }
   }
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
    if ("https".equals(r.getUrl().getScheme())) {
     try {
      startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
     } catch (Exception e) {
      android.widget.Toast.makeText(Main.this, "Нет браузера", 0).show();
     }
    }
    return true;
   }
  });
  webView.setWebChromeClient(new WebChromeClient() {
   public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
    if (pending != null) pending.onReceiveValue(null);
    pending = cb;
    try {
     startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), 1);
    } catch (Exception e) {
     pending = null;
     return false;
    }
    return true;
   }
  });
  webView.loadUrl("https://atlas.invalid/index.html");
 }

 protected void onActivityResult(int request, int result, Intent data) {
  if (pending != null) {
   pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
   pending = null;
  }
 }

 protected void onDestroy() {
  pool.shutdownNow();
  super.onDestroy();
 }
}

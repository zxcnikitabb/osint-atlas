package app.graphite.fieldatlas;
import android.app.*;
import android.webkit.*;
import android.net.Uri;
import android.content.Intent;
public class Main extends Activity {
 ValueCallback<Uri[]> pending;
 public void onCreate(android.os.Bundle state){
  super.onCreate(state);
  WebView w=new WebView(this);
  setContentView(w);
  getWindow().setStatusBarColor(0xff141516);
  w.setBackgroundColor(0xff141516);
  w.getSettings().setJavaScriptEnabled(true);
  w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setAllowFileAccess(false);
  w.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if(!"atlas.invalid".equals(u.getHost())) return null;
    String name=u.getLastPathSegment();
    try{return new WebResourceResponse(name.endsWith(".js")?"application/javascript":"text/html","UTF-8",getAssets().open(name));}
    catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",null);}
   }
   public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
    if("https".equals(r.getUrl().getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception e){android.widget.Toast.makeText(Main.this,"Нет браузера",0).show();}
    return true;
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(pending!=null)pending.onReceiveValue(null);
    pending=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),1);}
    catch(Exception e){pending=null;return false;}
    return true;
   }
  });
  w.loadUrl("https://atlas.invalid/index.html");
 }
 protected void onActivityResult(int request,int result,Intent data){
  if(pending!=null){pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));pending=null;}
 }
}

package local.forma.home;
import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.content.res.AssetManager;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import org.json.JSONObject;

public final class Main extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private WebView screen;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private static boolean local(String host) {
        String[] parts=host.split("\\.",-1);
        if(parts.length!=4)return false;
        for(String s:parts)if(!s.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(s)>255)return false;
        int a=Integer.parseInt(parts[0]),b=Integer.parseInt(parts[1]);
        return a==10 || (a==172&&b>=16&&b<=31) || (a==192&&b==168);
    }
    private final class Home {
        @JavascriptInterface public void merge(final int id,final String ip,final int port,final String data) {
            if(ip==null||!local(ip)||port<1||port>65535||data==null||data.length()>12582912) {
                answer(id,0,"");return;
            }
            worker.execute(()->{
                HttpURLConnection c=null;
                try{
                    JSONObject j=new JSONObject(data);
                    if(j.length()!=2||!j.getString("nonce").matches("[0-9a-f]{48}")||!j.getString("body").matches("[0-9a-f]+"))throw new IOException();
                    URL u=new URL("http",ip,port,"/v1/merge");
                    c=(HttpURLConnection)u.openConnection(Proxy.NO_PROXY);
                    c.setUseCaches(false); c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(4300); c.setReadTimeout(6500);
                    c.setRequestMethod("POST"); c.setDoOutput(true);
                    c.setRequestProperty("Content-Type","application/json");
                    byte[] bytes=data.getBytes(StandardCharsets.UTF_8);
                    c.setFixedLengthStreamingMode(bytes.length);
                    try(OutputStream os=c.getOutputStream()){os.write(bytes);}
                    int code=c.getResponseCode();
                    if(code!=200){answer(id,code,"");return;}
                    ByteArrayOutputStream result=new ByteArrayOutputStream();
                    try(InputStream in=c.getInputStream()){
                        byte[] block=new byte[8192];int n;
                        while((n=in.read(block))!=-1){
                            if(result.size()+n>12582912)throw new IOException();
                            result.write(block,0,n);
                        }
                    }
                    JSONObject obj=new JSONObject(result.toString("UTF-8"));
                    String nonce=obj.getString("nonce"),body=obj.getString("body");
                    if(!nonce.matches("[0-9a-f]{48}")||!body.matches("[0-9a-f]+"))throw new IOException();
                    answer(id,code,"{\"nonce\":\""+nonce+"\",\"body\":\""+body+"\"}");
                }catch(Exception e){answer(id,0,"");}finally{if(c!=null)c.disconnect();}
            });
        }
        private void answer(int id,int status,String body) {
            runOnUiThread(()->{
                if(screen!=null&&!isFinishing()&&(ORIGIN+"/index.html").equals(screen.getUrl()))
                    screen.evaluateJavascript("window.formaReply("+id+","+status+","+JSONObject.quote(body)+")",null);
            });
        }
    }
    private static WebResourceResponse blocked(){
        return new WebResourceResponse("text/plain","UTF-8",403,"Unavailable",null,new ByteArrayInputStream(new byte[0]));
    }
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        int dark=Color.rgb(9,15,23);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(dark);
        setContentView(root);
        if(android.os.Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets p=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(p.left,p.top,p.right,p.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        try {
            screen=new WebView(this);
            screen.setBackgroundColor(dark);
            WebSettings js=screen.getSettings();
            js.setJavaScriptEnabled(true);js.setDomStorageEnabled(true);
            js.setAllowFileAccess(false);js.setAllowContentAccess(false);
            js.setJavaScriptCanOpenWindowsAutomatically(false);
            js.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            js.setCacheMode(WebSettings.LOAD_NO_CACHE);
            WebView.setWebContentsDebuggingEnabled(false);
            android.webkit.CookieManager.getInstance().setAcceptCookie(false);
            screen.setWebViewClient(new WebViewClient(){
                @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
                @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request){
                    Uri url=request.getUrl();
                    if(!"GET".equals(request.getMethod())||!"https".equals(url.getScheme())||!"appassets.androidplatform.net".equals(url.getAuthority()))return blocked();
                    String file=url.getPath();
                    if(file==null||!file.matches("/(index\\.html|app\\.js|mobile\\.js|regular\\.ttf|bold\\.ttf)"))return blocked();
                    String type=file.endsWith("ttf")?"font/ttf":file.endsWith("js")?"application/javascript":"text/html";
                    try{
                        InputStream asset=getAssets().open(file.substring(1),AssetManager.ACCESS_STREAMING);
                        return new WebResourceResponse(type,file.endsWith("ttf")?null:"UTF-8",asset);
                    }catch(IOException e){return blocked();}
                }
            });
            screen.addJavascriptInterface(new Home(),"FormaNetwork");
            root.addView(screen,new FrameLayout.LayoutParams(-1,-1));
            screen.loadUrl(ORIGIN+"/index.html");
        }catch(RuntimeException error){
            TextView t=new TextView(this);
            t.setText("يرجى تحديث مكوّن WebView من إعدادات الجهاز ثم فتح Forma مجددًا.\n\nUpdate your system WebView to run Forma.");
            t.setTextColor(Color.WHITE);t.setPadding(60,90,60,60);t.setGravity(Gravity.CENTER);
            root.addView(t);
        }
    }
    @Override public void onBackPressed(){
        if(screen==null){finish();return;}
        screen.evaluateJavascript("(function(){var close=document.querySelector('[aria-label=\"Close\"]');if(close){close.click();return true}return false})()",value->{if(!"true".equals(value))moveTaskToBack(true);});
    }
    @Override public void onDestroy(){
        worker.shutdownNow();
        if(screen!=null){screen.removeJavascriptInterface("FormaNetwork");screen.destroy();screen=null;}
        super.onDestroy();
    }
}

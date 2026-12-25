package com.example.sudoku;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.JavascriptInterface;
import android.content.pm.ActivityInfo;
import android.webkit.WebResourceRequest;
public class MainActivity extends Activity {
  private WebView web;
  private final LanSession lan = new LanSession();
  public final class PuzzleBridge {
    private boolean permitted(){
      return android.os.Build.VERSION.SDK_INT<31||
        checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT)==android.content.pm.PackageManager.PERMISSION_GRANTED;
    }
    @JavascriptInterface public String paired(){
      if(!permitted()){
        runOnUiThread(()->{if(android.os.Build.VERSION.SDK_INT>=31)requestPermissions(new String[]{android.Manifest.permission.BLUETOOTH_CONNECT},71);});
        return "[]";
      }
      org.json.JSONArray result=new org.json.JSONArray();
      try{
        android.bluetooth.BluetoothAdapter adapter=getSystemService(android.bluetooth.BluetoothManager.class).getAdapter();
        if(adapter!=null&&adapter.isEnabled())for(android.bluetooth.BluetoothDevice d:adapter.getBondedDevices()){
          result.put(new org.json.JSONArray().put(d.getAddress()).put(d.getName()));
        }
      }catch(SecurityException ignored){return "[]";}
      return result.toString();
    }
    @JavascriptInterface public boolean radio(String address,String pin){
      if(!permitted())return false;
      try{
        android.bluetooth.BluetoothAdapter adapter=getSystemService(android.bluetooth.BluetoothManager.class).getAdapter();
        if(adapter==null||!adapter.isEnabled())return false;
        boolean host=address.isEmpty();
        android.bluetooth.BluetoothDevice d=host?null:adapter.getRemoteDevice(address);
        if(!host&&d.getBondState()!=android.bluetooth.BluetoothDevice.BOND_BONDED)return false;
        lan.pair(new PairedLink(adapter,d),host?null:pin);
        return true;
      }catch(SecurityException|IllegalArgumentException e){return false;}
    }
    @JavascriptInterface public String address(){return LanSession.localAddress();}
    @JavascriptInterface public String host(String address){return lan.host(address);}
    @JavascriptInterface public void join(String address,String code){lan.join(address,code);}
    @JavascriptInterface public boolean send(String json){return lan.send(json);}
    @JavascriptInterface public String poll(){return lan.poll();}
    @JavascriptInterface public void stop(){lan.stop();}
    @JavascriptInterface public void orientation(String mode){runOnUiThread(()->setRequestedOrientation("sensor".equals(mode)?ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR:ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));}
  }
  private void immersive(){
    getWindow().getDecorView().setSystemUiVisibility(
      View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
      View.SYSTEM_UI_FLAG_FULLSCREEN |
      View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
      View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN |
      View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
      View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    immersive();
    setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
    getWindow().getDecorView().setBackgroundColor(0xFF0D1A2E);
    web=new WebView(this);
    web.setBackgroundColor(0xFF0D1A2E);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){return !request.getUrl().toString().startsWith("file:///android_asset/");}
      @Override public boolean shouldOverrideUrlLoading(WebView view,String url){return !url.startsWith("file:///android_asset/");}
    });
    WebSettings s=web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccessFromFileURLs(false);
    s.setAllowUniversalAccessFromFileURLs(false);
    s.setAllowContentAccess(false);
    s.setBlockNetworkLoads(true);
    web.addJavascriptInterface(new PuzzleBridge(),"PuzzleNative");
    web.loadUrl("file:///android_asset/index.html");
    setContentView(web);
  }
  @Override public void onWindowFocusChanged(boolean hasFocus){
    super.onWindowFocusChanged(hasFocus);
    if(hasFocus)immersive();
  }
  @Override protected void onDestroy(){lan.destroy();if(web!=null){web.removeJavascriptInterface("PuzzleNative");web.destroy();web=null;}super.onDestroy();}
  @Override public void onBackPressed(){
    if(web!=null){
      web.evaluateJavascript(
        "(function(){return typeof window.sudokuNavigate==='function'&&window.sudokuNavigate('home')===true;})()",
        handled->{ if(!"true".equals(handled)) MainActivity.super.onBackPressed(); });
    }else super.onBackPressed();
  }
}
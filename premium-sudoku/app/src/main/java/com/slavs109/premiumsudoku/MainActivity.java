package com.slavs109.premiumsudoku;

import android.app.Activity;
import android.os.Bundle;
import android.graphics.Color;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.net.Uri;
import java.io.ByteArrayInputStream;

public final class MainActivity extends Activity {
    private WebView web;
    private static final String ENTRY="file:///android_asset/index.html";
    private static boolean local(Uri uri) {
        return uri != null && "file".equals(uri.getScheme()) &&
          (uri.getAuthority()==null||uri.getAuthority().isEmpty()) &&
          uri.getPath()!=null && uri.getPath().startsWith("/android_asset/") &&
          !uri.getPath().contains("..");
    }
    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().setStatusBarColor(Color.rgb(30,20,15));
        getWindow().setNavigationBarColor(Color.rgb(30,20,15));
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(30,20,15));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false); s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !local(r.getUrl());}
            @Override public boolean shouldOverrideUrlLoading(WebView v,String u){return !local(Uri.parse(u));}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r){return local(r.getUrl())?null:blocked();}
        });
        // No JS bridge, no network permission, no external navigation.
        web.loadUrl(ENTRY);
        setContentView(web);
    }
    @Override protected void onPause(){
        if(web!=null) {
            web.evaluateJavascript("window.RoyalStudy&&window.RoyalStudy.background()",null);
            web.onPause();
        }
        super.onPause();
    }
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override public void onBackPressed(){
        if(web!=null) web.evaluateJavascript("window.RoyalStudy&&window.RoyalStudy.back()",value->{if(!"true".equals(value))super.onBackPressed();});
        else super.onBackPressed();
    }
    @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}

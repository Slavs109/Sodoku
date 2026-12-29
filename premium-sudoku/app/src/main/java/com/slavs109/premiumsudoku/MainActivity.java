package com.slavs109.premiumsudoku;

import android.app.Activity;
import android.app.AlertDialog;
import android.webkit.RenderProcessGoneDetail;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.view.ViewGroup;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.view.WindowInsets;
import android.widget.FrameLayout;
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
    private OnBackInvokedCallback systemBack;
    private boolean backPending=false,foreground=false;
    private int automaticRecoveryCount=0;
    private boolean recoveryPending=false,pendingRendererCrash=false;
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
        if(Build.VERSION.SDK_INT>=33) {
            systemBack=this::handleBack;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT,systemBack);
        }
        createWebView();
    }
    private void createWebView() {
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
            @Override public boolean onRenderProcessGone(WebView dead,RenderProcessGoneDetail detail) {
                detachWebView(dead);
                if(isFinishing()||isDestroyed())return true;
                recoveryPending=true;
                pendingRendererCrash=detail.didCrash();
                if(foreground)recoverRenderer();
                return true;
            }
        });
        // No JS bridge, no network permission, no external navigation.
        // Android 15 enforces edge-to-edge for target SDK 35. Keep the board,
        // controls, dialog and text entry inside actual bars/cutout/IME insets.
        FrameLayout safeRoot=new FrameLayout(this);
        safeRoot.setBackgroundColor(Color.rgb(30,20,15));
        safeRoot.addView(web,new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,FrameLayout.LayoutParams.MATCH_PARENT));
        if(Build.VERSION.SDK_INT>=35) {
            getWindow().setDecorFitsSystemWindows(false);
            safeRoot.setOnApplyWindowInsetsListener((v,windowInsets)->{
                Insets safe=windowInsets.getInsets(WindowInsets.Type.systemBars()
                    |WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(safeRoot);
        if(Build.VERSION.SDK_INT>=35)safeRoot.requestApplyInsets();
        web.loadUrl(ENTRY);
    }
    private void recoverRenderer(){
        if(!recoveryPending||isFinishing()||isDestroyed())return;
        recoveryPending=false;
        if(!pendingRendererCrash&&automaticRecoveryCount++==0) {
            createWebView();
        } else {
            new AlertDialog.Builder(this)
                .setTitle("Recover study / Recuperar estudio")
                .setMessage("The display stopped. Saved progress is retained. / La pantalla se detuvo. Se conserva el progreso guardado.")
                .setPositiveButton("Retry / Reintentar",(dialog,which)->createWebView())
                .setNegativeButton("Close / Cerrar",(dialog,which)->finish())
                .setCancelable(false).show();
        }
    }
    private void detachWebView(WebView view) {
        if(view==null)return;
        if(view.getParent() instanceof ViewGroup)((ViewGroup)view.getParent()).removeView(view);
        if(web==view)web=null;
        backPending=false;
        view.destroy();
    }
    @Override protected void onPause(){
        foreground=false;
        final WebView current=web;
        if(current!=null) {
            final boolean[] paused={false};
            Runnable pauseRenderer=()->{if(!paused[0]&&!foreground&&web==current){paused[0]=true;current.onPause();}};
            current.evaluateJavascript("window.RoyalStudy&&window.RoyalStudy.background()",value->pauseRenderer.run());
            current.postDelayed(pauseRenderer,350);
        }
        super.onPause();
    }
    @Override protected void onResume(){super.onResume();foreground=true;if(recoveryPending)recoverRenderer();if(web!=null)web.onResume();}
    private void handleBack(){
        final WebView current=web;
        if(current==null){finish();return;}
        if(backPending)return;
        backPending=true;
        current.evaluateJavascript("window.RoyalStudy&&window.RoyalStudy.back()",value->{
            if(web!=current||isFinishing()||isDestroyed())return;
            backPending=false;
            if(!"true".equals(value))finish();
        });
        current.postDelayed(()->{if(web==current)backPending=false;},600);
    }
    @Override public void onBackPressed(){handleBack();}
    @Override protected void onDestroy(){
        if(Build.VERSION.SDK_INT>=33&&systemBack!=null)getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(systemBack);
        detachWebView(web);
        super.onDestroy();
    }
}

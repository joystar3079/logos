package app.malssum.first;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** 앱 안에 든 화면(assets/www)을 보여 주는 창 */
final class Web {
    static final String PAGE = "file:///android_asset/www/index.html";
    static final int NIGHT = 0xFF050609;

    private Web() { }

    @SuppressLint("SetJavaScriptEnabled")
    static WebView open(Activity a, String part, Runnable broken) {
        WebView web = new WebView(a);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setDefaultFocusHighlightEnabled(false);     // 자판을 쓸 때 화면이 뿌옇게 덮이지 않게
        web.setOnLongClickListener(v -> true);          // 길게 눌러도 글자가 선택되지 않게

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setTextZoom(100);                             // 글자 크기는 앱에서 고른 대로
        s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);                   // 인터넷을 쓰지 않는다

        web.addJavascriptInterface(new Phone(a), "Phone");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;                            // 앱 안의 화면 말고는 열지 않는다
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                broken.run();
                return true;
            }
        });
        web.loadUrl(PAGE + part);
        return web;
    }

    static void close(WebView web) {
        if (web == null) return;
        ViewGroup frame = (ViewGroup) web.getParent();
        if (frame != null) frame.removeView(web);
        web.destroy();
    }

    static void call(WebView web, String what) {
        if (web != null) web.evaluateJavascript("window.APP&&APP." + what, null);
    }
}

package app.malssum.first;

import android.app.Activity;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebView;
import android.widget.FrameLayout;

/** 설정 화면 */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = Web.open(this, "#home", this::broken);
        setContentView(Build.VERSION.SDK_INT >= 35 ? inside(web) : web);
    }

    /** 안드로이드 15부터는 앱 화면이 상태 표시줄 뒤까지 깔린다. 그만큼 안으로 들여 예전과 같은 자리에 보여 준다. */
    private View inside(WebView page) {
        FrameLayout box = new FrameLayout(this);
        box.setBackgroundColor(Web.NIGHT);
        box.addView(page);
        box.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
        getWindow().setNavigationBarContrastEnforced(false);
        return box;
    }

    /** 화면을 그리는 부분이 멈췄으면 새로 만든다. */
    private void broken() {
        Web.close(web);
        web = null;
        recreate();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        Web.call(web, "home()");              // 권한을 켜고 돌아왔거나 말씀을 읽고 온 것을 반영한다
        WatchService.sync(this);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        Web.close(web);
        super.onDestroy();
    }
}

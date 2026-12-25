package app.malssum.first;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/** 설정 화면 */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = Web.open(this, "#home", this::broken);
        setContentView(web);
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

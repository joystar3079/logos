package app.malssum.first;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.AudioPlaybackConfiguration;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;
import android.window.OnBackInvokedDispatcher;

/**
 * 휴대폰 잠금 화면보다 먼저 보이는 말씀 화면.
 * 화면이 꺼질 때 미리 띄워 두고, 켜지는 순간 빛과 말씀이 펼쳐진다.
 * 정한 시간이 다 지나면 휴대폰의 진짜 잠금 화면(패턴·지문)을 부른다. 잠금 자체는 건드리지 않는다.
 */
public class LockActivity extends Activity {
    static final String TRIAL = "trial";                 // 설정 화면의 '지금 해 보기'로 열었다
    private static LockActivity shown;                    // 지금 떠 있는 말씀 화면
    private static boolean readied;                       // 화면이 꺼진 것을 알고 다음 말씀을 준비했다

    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;
    private boolean trial;
    private boolean reading;                              // 말씀 보는 시간이 아직 남아 있다
    private boolean over;                                 // 이번에 볼 시간을 다 채웠다
    private boolean calling;                              // 긴급 전화를 열었다
    private boolean leaving;                              // 시간이 남았는데 홈으로 나갔다
    private boolean front;                                // 지금 이 화면이 맨 앞에 있다

    /** 화면에 문제가 생겨 시간이 끝나지 않더라도 휴대폰을 못 쓰는 일이 없게 한다. */
    private final Runnable rescue = new Runnable() {
        @Override
        public void run() {
            if (reading) moveOn();
        }
    };
    /** 시간이 남았는데 홈으로 나갔으면 말씀으로 되돌아온다. */
    private final Runnable comeBack = () -> {
        if (reading && shown == this && awake() && !busy(this)) raise(this);
    };

    /* ---------- 지켜보는 쪽(WatchService)에서 부른다 ---------- */

    /** 화면이 꺼졌다: 다음에 켤 때를 위해 말씀 화면을 올려 둔다. */
    static void prepare(Context c) {
        if (shown != null && shown.front && shown.awake()) return;     // 신호가 늦게 왔다. 이미 켜져서 보고 있다
        readied = true;
        if (shown != null) shown.sleep();
        if (allowed(c, "꺼짐")) raise(c);
    }

    /** 화면이 켜졌다. 꺼졌다는 신호가 늦거나 빠졌더라도 이때 말씀을 띄운다. */
    static void screenOn(Context c) {
        if (shown != null && !readied) shown.sleep();
        readied = false;
        if ((shown == null || !shown.front) && allowed(c, "켜짐")) raise(c);
        if (shown != null) shown.wake();
    }

    private static boolean allowed(Context c, String when) {
        boolean busy = busy(c), overlay = Settings.canDrawOverlays(c);
        Log.i("malssum", when + " 통화·알람=" + busy + " 위에 표시=" + overlay + " 떠 있음=" + (shown != null));
        return !busy && overlay;
    }

    private static void raise(Context c) {
        c.startActivity(new Intent(c, LockActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION | Intent.FLAG_ACTIVITY_NO_USER_ACTION));
    }

    /** 전화가 오거나 통화 중이거나 알람이 울리면 말씀 화면을 올리지 않는다. */
    private static boolean busy(Context c) {
        AudioManager audio = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (audio.getMode() != AudioManager.MODE_NORMAL) return true;
        for (AudioPlaybackConfiguration sound : audio.getActivePlaybackConfigurations()) {
            int use = sound.getAudioAttributes().getUsage();
            if (use == AudioAttributes.USAGE_ALARM || use == AudioAttributes.USAGE_NOTIFICATION_RINGTONE) return true;
        }
        return false;
    }

    private boolean awake() {
        return ((PowerManager) getSystemService(Context.POWER_SERVICE)).isInteractive();
    }

    /* ---------- 화면 ---------- */

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (Build.VERSION.SDK_INT >= 27) setShowWhenLocked(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams look = getWindow().getAttributes();
            look.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(look);
        }
        shown = this;
        trial = getIntent().getBooleanExtra(TRIAL, false);
        web = Web.open(this, "#read", this::broken);
        setContentView(web);
        fullScreen();
        if (Build.VERSION.SDK_INT >= 33) watchBack();
        if (awake()) begin();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        shown = this;
        trial = i.getBooleanExtra(TRIAL, false);
    }

    @Override
    protected void onResume() {
        super.onResume();
        front = true;
        calling = false;
        leaving = false;
        if (web != null) web.onResume();
        Web.call(web, "hold(false)");
        if (awake()) wake();
        if (reading) watchTime();
    }

    @Override
    protected void onPause() {
        front = false;
        Web.call(web, "hold(true)");
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) fullScreen();
    }

    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.hide(WindowInsets.Type.systemBars());
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /* ---------- 말씀 보는 시간 ---------- */

    private void wake() {
        begin();
        if (web != null) web.onResume();
        Web.call(web, "wake()");                          // 이미 말씀이 나오고 있으면 아무 일도 없다
    }

    private void begin() {
        if (reading || over) return;
        reading = true;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        watchTime();
    }

    private void watchTime() {
        main.removeCallbacks(rescue);
        main.postDelayed(rescue, Store.seconds(this) * 1000L + 25000L);
    }

    private void sleep() {
        reading = false;
        over = false;
        leaving = false;
        main.removeCallbacksAndMessages(null);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        Web.call(web, "sleep()");
    }

    /** 정한 시간이 다 지났다 */
    void timeOver() {
        reading = false;
        over = true;
        main.removeCallbacksAndMessages(null);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** 시간이 다 지나 저절로 넘어간다. 전화가 오거나 알람이 울리는 동안에는 끝나기를 기다린다. */
    void moveOn() {
        timeOver();
        if (front && !busy(this)) openKeyguard();
        else main.postDelayed(this::moveOn, 1000L);
    }

    /** 휴대폰의 진짜 잠금 화면을 부른다. 풀리면 이 화면은 닫힌다. */
    void openKeyguard() {
        timeOver();
        Web.call(web, "stop()");                          // 시간을 세던 중이었다면 멈춘다
        KeyguardManager keyguard = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (!keyguard.isKeyguardLocked()) {               // 지문으로 이미 풀렸거나 잠기지 않은 휴대폰
            close();
            return;
        }
        keyguard.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
            @Override
            public void onDismissSucceeded() {
                if (over) close();                        // 그사이 화면을 껐다 켰으면 새 말씀을 마저 본다
            }

            @Override
            public void onDismissError() {
                if (over) close();                        // 원래 잠금 화면이 그대로 나온다
            }
            // 취소하면 '잠금 풀기' 단추가 남아 있어 다시 누를 수 있다
        });
    }

    /** 긴급 전화는 시간을 기다리지 않는다. */
    void emergency() {
        calling = true;
        String[] ways = {"com.android.phone.EmergencyDialer.DIAL", "android.intent.action.DIAL_EMERGENCY"};
        for (String way : ways) {
            try {
                startActivity(new Intent(way).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS));
                return;
            } catch (RuntimeException e) {
                // 이 휴대폰에는 없는 이름이면 다음 이름을 써 본다
            }
        }
        openKeyguard();                                   // 잠금 화면에 있는 긴급 전화 단추를 쓴다
    }

    /** 화면을 그리는 부분이 멈췄으면 닫아서 원래 잠금 화면이 나오게 한다. */
    private void broken() {
        Web.close(web);
        web = null;
        close();
    }

    private void close() {
        if (shown == this) shown = null;
        reading = false;
        main.removeCallbacksAndMessages(null);
        finishAndRemoveTask();
        overridePendingTransition(0, 0);
    }

    /* ---------- 시간이 다 지나기 전에 나가려 할 때 ---------- */

    @Override
    public void onBackPressed() {
        back();
    }

    /** 안드로이드 16부터는 뒤로 가기를 여기로 알려 준다. */
    private void watchBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    private void back() {
        if (!reading) openKeyguard();
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        leaving = reading && !calling;
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (!awake()) {                                   // 화면이 꺼졌다. 신호를 기다리지 않고 바로 준비한다
            readied = true;
            sleep();
            return;
        }
        if (!leaving) return;
        leaving = false;
        if (trial) close();
        else main.postDelayed(comeBack, 250L);
    }

    @Override
    protected void onDestroy() {
        if (shown == this) shown = null;
        main.removeCallbacksAndMessages(null);
        Web.close(web);
        super.onDestroy();
    }
}

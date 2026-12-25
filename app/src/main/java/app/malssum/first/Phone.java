package app.malssum.first;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

/** 화면(app.js)이 휴대폰 기능을 부를 때 쓰는 다리. 앱 안에 든 화면에서만 부를 수 있다. */
final class Phone {
    private final Activity owner;

    Phone(Activity owner) {
        this.owner = owner;
    }

    @JavascriptInterface
    public String load() {
        return Store.load(owner);
    }

    @JavascriptInterface
    public void save(String json) {
        Store.save(owner, json);
    }

    /** 휴대폰 화면이 켜져 있는지 */
    @JavascriptInterface
    public boolean awake() {
        PowerManager power = (PowerManager) owner.getSystemService(Context.POWER_SERVICE);
        return power.isInteractive();
    }

    /** 설정 화면의 켜기/끄기 */
    @JavascriptInterface
    public void power(boolean on) {
        owner.runOnUiThread(() -> WatchService.sync(owner));
    }

    /** '지금 해 보기' */
    @JavascriptInterface
    public void tryNow() {
        owner.runOnUiThread(() -> owner.startActivity(
                new Intent(owner, LockActivity.class).putExtra(LockActivity.TRIAL, true)));
    }

    /** 처음에 허용해야 하는 것들이 되어 있는지 */
    @JavascriptInterface
    public String status() {
        PowerManager power = (PowerManager) owner.getSystemService(Context.POWER_SERVICE);
        KeyguardManager keyguard = (KeyguardManager) owner.getSystemService(Context.KEYGUARD_SERVICE);
        return "{\"overlay\":" + Settings.canDrawOverlays(owner)
                + ",\"battery\":" + power.isIgnoringBatteryOptimizations(owner.getPackageName())
                + ",\"secure\":" + keyguard.isDeviceSecure()
                + ",\"sdk\":" + Build.VERSION.SDK_INT + "}";
    }

    /** 허용하는 화면을 열어 준다 */
    @JavascriptInterface
    public void ask(String what) {
        owner.runOnUiThread(() -> {
            Uri me = Uri.parse("package:" + owner.getPackageName());
            if ("overlay".equals(what)) {
                open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, me), Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
            } else if ("battery".equals(what)) {
                // 제한을 바로 풀어 달라고 하지 않고, 사용자가 직접 고르는 설정 화면을 연다
                if (Build.VERSION.SDK_INT >= 31) open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me), Settings.ACTION_SETTINGS);
                else open(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS), Settings.ACTION_SETTINGS);
            } else if ("details".equals(what)) {
                open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me), Settings.ACTION_SETTINGS);
            } else {
                open(new Intent(Settings.ACTION_SECURITY_SETTINGS), Settings.ACTION_SETTINGS);
            }
        });
    }

    private void open(Intent first, String spare) {
        try {
            owner.startActivity(first);
        } catch (ActivityNotFoundException | SecurityException e) {
            owner.startActivity(new Intent(spare));
        }
    }

    /** 말씀 보는 시간이 다 지났다 */
    @JavascriptInterface
    public void over() {
        owner.runOnUiThread(() -> {
            if (owner instanceof LockActivity) ((LockActivity) owner).timeOver();
        });
    }

    /** 시간이 다 지나 저절로 잠금 화면으로 넘어간다 */
    @JavascriptInterface
    public void moveOn() {
        owner.runOnUiThread(() -> {
            if (owner instanceof LockActivity) ((LockActivity) owner).moveOn();
        });
    }

    /** '잠금 풀기' 단추를 눌러 휴대폰의 잠금 화면(패턴·지문)으로 넘어간다 */
    @JavascriptInterface
    public void unlock() {
        owner.runOnUiThread(() -> {
            if (owner instanceof LockActivity) ((LockActivity) owner).openKeyguard();
        });
    }

    @JavascriptInterface
    public void emergency() {
        owner.runOnUiThread(() -> {
            if (owner instanceof LockActivity) ((LockActivity) owner).emergency();
        });
    }
}

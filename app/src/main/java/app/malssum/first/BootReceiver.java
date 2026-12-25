package app.malssum.first;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 휴대폰을 다시 켰거나 앱을 새 버전으로 바꿨을 때 이어서 작동하게 한다. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String what = i.getAction();
        if ((Intent.ACTION_BOOT_COMPLETED.equals(what) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(what)) && Store.on(c)) {
            WatchService.sync(c);
        }
    }
}

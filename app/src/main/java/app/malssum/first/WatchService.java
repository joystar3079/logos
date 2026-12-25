package app.malssum.first;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/** 화면이 꺼지고 켜지는 것을 지켜보다가, 꺼질 때 말씀 화면을 미리 올려 둔다. */
public class WatchService extends Service {
    private static final String CHANNEL = "watch";

    private final BroadcastReceiver screen = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            if (Intent.ACTION_SCREEN_OFF.equals(i.getAction())) LockActivity.prepare(c);
            else LockActivity.screenOn(c);
        }
    };

    /** 설정에 맞춰 켜거나 끈다 */
    static void sync(Context c) {
        Intent i = new Intent(c, WatchService.class);
        if (Store.on(c)) c.startForegroundService(i);
        else c.stopService(i);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationManager notes = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel channel = new NotificationChannel(CHANNEL, getString(R.string.watch_channel), NotificationManager.IMPORTANCE_MIN);
        channel.setShowBadge(false);
        notes.createNotificationChannel(channel);

        IntentFilter filter = new IntentFilter();
        filter.addAction(Intent.ACTION_SCREEN_OFF);
        filter.addAction(Intent.ACTION_SCREEN_ON);
        filter.setPriority(IntentFilter.SYSTEM_HIGH_PRIORITY - 1);     // 다른 앱보다 먼저 듣는다
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(screen, filter, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(screen, filter);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        PendingIntent home = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification note = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_note)
                .setContentTitle(getString(R.string.watching))
                .setContentIntent(home)
                .setOngoing(true)
                .build();
        try {
            if (Build.VERSION.SDK_INT >= 34) startForeground(1, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            else startForeground(1, note);
        } catch (RuntimeException e) {
            stopSelf();                       // 휴대폰이 허락하지 않으면 멈추고, 앱을 열 때 다시 켠다
            return START_NOT_STICKY;
        }
        return START_STICKY;                  // 휴대폰이 잠시 멈추더라도 다시 살린다
    }

    @Override
    public void onDestroy() {
        unregisterReceiver(screen);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}

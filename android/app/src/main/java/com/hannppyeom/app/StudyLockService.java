package com.hannppyeom.app;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;

/** User-enabled screen-cycle listener. Never unlocks keyguard or turns the screen on. */
public class StudyLockService extends Service {
    static final String PREFS = "study-lock";
    static final String ENABLED = "automatic";
    private static final String STOP = "com.hannppyeom.app.STOP_AUTO_LOCK";
    private static final int ID = 8;
    static volatile boolean running;
    private boolean registered;
    private boolean armed;
    private final BroadcastReceiver screens = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) { armed = true; return; }
            if (!Intent.ACTION_SCREEN_ON.equals(intent.getAction()) || !armed) return;
            armed = false;
            if (!Settings.canDrawOverlays(context)) { disable(context); return; }
            if (!getSharedPreferences(PREFS, MODE_PRIVATE).getBoolean(ENABLED, false)) return;
            if (!getSystemService(KeyguardManager.class).isKeyguardLocked()) return;
            try {
                startActivity(new Intent(context, StudyLockActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
            } catch (RuntimeException error) {
                // Some manufacturers further restrict background launches. Keep the stop control available.
                android.util.Log.w("StudyLock", "Lock cover launch was blocked", error);
            }
        }
    };
    static void disable(Context context) {
        context.getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean(ENABLED, false).apply();
        context.stopService(new Intent(context, StudyLockService.class));
    }
    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if ((intent != null && STOP.equals(intent.getAction())) || !Settings.canDrawOverlays(this)
            || !getSharedPreferences(PREFS, MODE_PRIVATE).getBoolean(ENABLED, false)) {
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putBoolean(ENABLED, false).apply();
            stopSelf(); return START_NOT_STICKY;
        }
        NotificationManager manager = getSystemService(NotificationManager.class);
        String channel = "automatic-study-lock";
        manager.createNotificationChannel(new NotificationChannel(channel, "잠금화면 자동 표시", NotificationManager.IMPORTANCE_LOW));
        PendingIntent stop = PendingIntent.getService(this, 0, new Intent(this, StudyLockService.class).setAction(STOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent settings = PendingIntent.getActivity(this, 1, new Intent(this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(this, channel).setSmallIcon(android.R.drawable.ic_menu_agenda)
            .setContentTitle("한뼘 잠금화면 자동 표시 켜짐").setContentText("휴대폰을 잠갔다 켜면 짧은 글을 보여줘요.")
            .setContentIntent(settings).setOngoing(true).setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(null, "자동 표시 끄기", stop).build()).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(ID, notification);
        if (!registered) {
            IntentFilter filter = new IntentFilter(Intent.ACTION_SCREEN_OFF); filter.addAction(Intent.ACTION_SCREEN_ON);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(screens, filter, Context.RECEIVER_NOT_EXPORTED);
            else registerReceiver(screens, filter);
            registered = true;
        }
        running = true;
        return START_NOT_STICKY;
    }
    @Override public void onDestroy() {
        running = false;
        if (registered) unregisterReceiver(screens);
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}

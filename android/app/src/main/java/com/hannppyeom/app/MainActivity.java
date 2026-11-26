package com.hannppyeom.app;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.InputStreamReader;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String CHANNEL = "study-lock";
    private static final int NOTIFICATION = 7;
    private WebView webView;
    private final Map<String, String> headers = new HashMap<>();

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(getAssets().open("_headers")))) {
            boolean global = false;
            for (String line; (line = reader.readLine()) != null;) {
                if (line.startsWith("/")) global = line.trim().equals("/*");
                else if (global && line.contains(":")) {
                    int colon = line.indexOf(':');
                    headers.put(line.substring(0, colon).trim(), line.substring(colon + 1).trim());
                }
            }
        } catch (Exception e) { finish(); return; }
        webView = new WebView(this);
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.addJavascriptInterface(new StudyBridge(), "Hannppyeom");
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isLocal(request.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!isLocal(request.getUrl()) || !"GET".equals(request.getMethod())) return error(403, "Forbidden");
                String path = request.getUrl().getPath();
                if (path == null || path.contains("..") || path.contains("\\") || path.equals("/_headers")) return error(404, "Not Found");
                String asset = path.equals("/") ? "index.html" : path.substring(1);
                try { return new WebResourceResponse(mime(asset), "UTF-8", 200, "OK", headers, getAssets().open(asset)); }
                catch (Exception e) { return error(404, "Not Found"); }
            }
        });
        setContentView(webView);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { if (webView.canGoBack()) webView.goBack(); else moveTaskToBack(true); });
        webView.loadUrl("https://" + HOST + "/#home");
    }
    private boolean isLocal(Uri uri) { return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && (uri.getPort() == -1 || uri.getPort() == 443); }
    private WebResourceResponse error(int code, String reason) { return new WebResourceResponse("text/plain", "UTF-8", code, reason, headers, new ByteArrayInputStream(reason.getBytes())); }
    private String mime(String file) {
        if (file.endsWith(".html")) return "text/html";
        if (file.endsWith(".js")) return "application/javascript";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".svg")) return "image/svg+xml";
        if (file.endsWith(".png")) return "image/png";
        if (file.endsWith(".webmanifest") || file.endsWith(".json")) return "application/json";
        return "text/plain";
    }
    public class StudyBridge {
        @JavascriptInterface public void openStudyLock() { runOnUiThread(() -> startActivity(new Intent(MainActivity.this, StudyLockActivity.class))); }
        @JavascriptInterface public void enableStudyNotification() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION);
                else showStudyNotification();
            });
        }
        @JavascriptInterface public void disableStudyNotification() {
            runOnUiThread(() -> { getSystemService(NotificationManager.class).cancel(NOTIFICATION); Toast.makeText(MainActivity.this, "학습 잠금화면 알림을 껐어요.", Toast.LENGTH_SHORT).show(); });
        }
    }
    @Override public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        if (request == NOTIFICATION && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) showStudyNotification();
        else if (request == NOTIFICATION) Toast.makeText(this, "알림이 꺼져 있어요. 앱 안의 체험 버튼은 계속 쓸 수 있어요.", Toast.LENGTH_LONG).show();
    }
    private void showStudyNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "학습 잠금화면", NotificationManager.IMPORTANCE_DEFAULT));
        if (!manager.areNotificationsEnabled() || manager.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE) {
            Toast.makeText(this, "휴대폰 설정에서 한뼘의 알림을 켜 주세요.", Toast.LENGTH_LONG).show(); return;
        }
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, StudyLockActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        manager.notify(NOTIFICATION, new Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_menu_agenda).setContentTitle("잠깐, 한 뼘 읽기")
            .setContentText("눌러서 짧은 글을 읽고 밀어서 닫아요.").setContentIntent(open)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).build());
        Toast.makeText(this, "알림을 누르면 학습 잠금화면이 열려요.", Toast.LENGTH_LONG).show();
    }
    // API 33+ uses the dispatcher above; this override is only for Android 9–12.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() { if (webView.canGoBack()) webView.goBack(); else super.onBackPressed(); }
    @Override protected void onDestroy() { if (webView != null) { webView.removeJavascriptInterface("Hannppyeom"); webView.destroy(); } super.onDestroy(); }
}

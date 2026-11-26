package com.hannppyeom.app;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Reading cover displayed above keyguard; finishing never dismisses the system lock. */
public class StudyLockActivity extends Activity {
    private boolean closing = false;
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private TextView text(String value, int size, int color) {
        TextView view = new TextView(this); view.setText(value); view.setTextSize(size); view.setTextColor(color);
        view.setPadding(0, dp(12), 0, dp(12)); view.setLineSpacing(dp(7), 1); return view;
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        setShowWhenLocked(true);
        JSONObject content;
        try (java.io.InputStream input = getAssets().open("study-lock-content.json")) {
            java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            for (int count; (count = input.read(buffer)) != -1;) bytes.write(buffer, 0, count);
            content = new JSONObject(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception e) { finish(); return; }
        int cream = Color.rgb(240, 245, 229);
        LinearLayout layout = new LinearLayout(this); layout.setOrientation(LinearLayout.VERTICAL);
        layout.setBackgroundColor(Color.rgb(22, 60, 48)); layout.setPadding(dp(26), dp(24), dp(26), dp(24));
        layout.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(dp(26) + insets.getSystemWindowInsetLeft(), dp(24) + insets.getSystemWindowInsetTop(), dp(26) + insets.getSystemWindowInsetRight(), dp(24) + insets.getSystemWindowInsetBottom()); return insets;
        });
        TextView clock = text(new SimpleDateFormat("HH:mm", Locale.KOREAN).format(new Date()), 42, cream);
        clock.setGravity(Gravity.CENTER); layout.addView(clock);
        layout.addView(text("잠깐, 한 뼘 읽기", 14, Color.rgb(191, 217, 174)));
        ScrollView scroll = new ScrollView(this);
        LinearLayout story = new LinearLayout(this); story.setOrientation(LinearLayout.VERTICAL);
        TextView title = text(content.optString("title"), 26, cream); title.setAccessibilityHeading(true); story.addView(title);
        story.addView(text(content.optString("passage"), 19, cream));
        story.addView(text(content.optString("prompt"), 16, Color.rgb(204, 226, 188)));
        scroll.addView(story); layout.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        layout.addView(text("오른쪽 끝까지 밀어서 닫기", 14, cream));
        SeekBar slider = new SeekBar(this); slider.setMax(100); slider.setContentDescription("오른쪽 끝까지 밀어 학습 화면 닫기");
        slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onStartTrackingTouch(SeekBar view) {}
            public void onProgressChanged(SeekBar view, int progress, boolean fromUser) { if (fromUser && progress == 100) closeCover(); }
            public void onStopTrackingTouch(SeekBar view) { if (!closing) view.setProgress(0); }
        }); layout.addView(slider, new LinearLayout.LayoutParams(-1, dp(64)));
        Button close = new Button(this); close.setText("학습 화면 닫기"); close.setOnClickListener(v -> closeCover()); layout.addView(close);
        layout.addView(text("원래 휴대폰의 보안 잠금은 그대로 유지돼요.", 12, Color.rgb(191, 217, 174)));
        setContentView(layout);
    }
    private void closeCover() { if (!closing) { closing = true; finish(); } }
}

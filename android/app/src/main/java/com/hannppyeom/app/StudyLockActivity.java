package com.hannppyeom.app;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.graphics.Typeface;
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
import org.json.JSONArray;
import org.json.JSONObject;

/** Reading cover displayed above keyguard; finishing never dismisses the system lock. */
public class StudyLockActivity extends Activity {
    private boolean closing = false;
    private final BroadcastReceiver screenOff = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) { closeCover(); }
    };
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private TextView text(String value, int size, int color) {
        TextView view = new TextView(this); view.setText(value); view.setTextSize(size); view.setTextColor(color);
        view.setPadding(0, dp(12), 0, dp(12)); view.setLineSpacing(dp(7), 1); return view;
    }
    private TextView studyText(CharSequence value, int size, int color, int spacing) {
        TextView view = text("", size, color);
        view.setText(value);
        view.setPadding(0, dp(spacing), 0, dp(spacing));
        view.setLineSpacing(dp(3), 1);
        return view;
    }
    private void addGlossary(LinearLayout story, JSONArray words, int cream, int softGreen) {
        if (words == null) return;
        Configuration screen = getResources().getConfiguration();
        int columns = screen.screenWidthDp >= 340 && screen.fontScale <= 1.2f ? 2 : 1;
        int column = 0;
        LinearLayout row = null;
        for (int i = 0; i < words.length(); i++) {
            JSONObject entry = words.optJSONObject(i);
            if (entry == null) continue;
            String word = entry.optString("word");
            String meaning = entry.optString("meaning");
            if (word.isEmpty() || meaning.isEmpty()) continue;

            if (column == 0) {
                row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                row.setBaselineAligned(false);
                LinearLayout.LayoutParams rowParams = new LinearLayout.LayoutParams(-1, -2);
                rowParams.bottomMargin = dp(8);
                story.addView(row, rowParams);
            }

            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setPadding(dp(9), dp(6), dp(9), dp(6));
            GradientDrawable background = new GradientDrawable();
            background.setColor(Color.rgb(36, 84, 65));
            background.setCornerRadius(dp(8));
            background.setStroke(dp(1), Color.rgb(83, 121, 99));
            card.setBackground(background);

            TextView term = studyText(word, 14, cream, 0);
            term.setTypeface(null, Typeface.BOLD);
            card.addView(term);
            card.addView(studyText(meaning, 13, softGreen, 2));
            LinearLayout.LayoutParams cardParams = new LinearLayout.LayoutParams(0, -1, 1);
            if (column > 0) cardParams.setMarginStart(dp(8));
            row.addView(card, cardParams);
            column = (column + 1) % columns;
        }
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
        TextView clock = text(new SimpleDateFormat("HH:mm", Locale.KOREAN).format(new Date()), 42, cream);
        clock.setGravity(Gravity.CENTER); layout.addView(clock);
        ScrollView scroll = new ScrollView(this);
        LinearLayout story = new LinearLayout(this); story.setOrientation(LinearLayout.VERTICAL);
        int softGreen = Color.rgb(204, 226, 188);
        TextView title = text(content.optString("title"), 26, cream);
        title.setAccessibilityHeading(true);
        story.addView(title);
        story.addView(studyText(content.optString("definition"), 17, cream, 2));
        story.addView(studyText("예를 들어, " + content.optString("example"), 14, softGreen, 4));

        TextView glossaryTitle = studyText(content.optString("glossaryTitle"), 16, softGreen, 8);
        glossaryTitle.setTypeface(null, Typeface.BOLD);
        glossaryTitle.setAccessibilityHeading(true);
        story.addView(glossaryTitle);
        addGlossary(story, content.optJSONArray("words"), cream, softGreen);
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
        SafeArea.apply(layout, dp(26), dp(24), false);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(screenOff, new IntentFilter(Intent.ACTION_SCREEN_OFF), Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(screenOff, new IntentFilter(Intent.ACTION_SCREEN_OFF));
        registered = true;
    }
    private boolean registered;
    @Override protected void onDestroy() { if (registered) unregisterReceiver(screenOff); super.onDestroy(); }
    private void closeCover() { if (!closing) { closing = true; finish(); } }
}

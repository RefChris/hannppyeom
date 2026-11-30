package com.hannppyeom.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.graphics.Typeface;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StyleSpan;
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
        ScrollView scroll = new ScrollView(this);
        LinearLayout story = new LinearLayout(this); story.setOrientation(LinearLayout.VERTICAL);
        int softGreen = Color.rgb(204, 226, 188);
        LinearLayout definitionCard = new LinearLayout(this);
        definitionCard.setOrientation(LinearLayout.VERTICAL);
        definitionCard.setPadding(dp(14), dp(10), dp(14), dp(10));

        GradientDrawable cardBackground = new GradientDrawable();
        cardBackground.setColor(Color.rgb(36, 84, 65));
        cardBackground.setCornerRadius(dp(12));
        cardBackground.setStroke(dp(1), Color.rgb(83, 121, 99));
        definitionCard.setBackground(cardBackground);
        definitionCard.setElevation(dp(3));

        TextView title = studyText(content.optString("title"), 20, cream, 3);
        title.setTypeface(null, Typeface.BOLD);
        title.setAccessibilityHeading(true);
        definitionCard.addView(title);
        definitionCard.addView(studyText(content.optString("definition"), 15, cream, 2));
        definitionCard.addView(studyText("예를 들어, " + content.optString("example"), 13, softGreen, 3));
        story.addView(definitionCard);
        TextView glossaryTitle = studyText(content.optString("glossaryTitle"), 16, softGreen, 8);
        glossaryTitle.setTypeface(null, Typeface.BOLD);
        glossaryTitle.setAccessibilityHeading(true);
        story.addView(glossaryTitle);
        JSONArray words = content.optJSONArray("words");
        if (words != null) {
            for (int i = 0; i < words.length(); i++) {
                JSONObject entry = words.optJSONObject(i);
                if (entry == null) continue;
                String word = entry.optString("word");
                String meaning = entry.optString("meaning");
                if (word.isEmpty() || meaning.isEmpty()) continue;
                SpannableString line = new SpannableString(word + " · " + meaning);
                line.setSpan(new StyleSpan(Typeface.BOLD), 0, word.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                story.addView(studyText(line, 15, cream, 4));
            }
        }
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

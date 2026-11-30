package com.hannppyeom.app;

import android.graphics.Insets;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;

/** Reserve system space outside the WebView so fixed web controls stay above it. */
final class SafeArea {
    static void apply(View root, int horizontal, int vertical, boolean includeKeyboard) {
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                int types = WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout();
                if (includeKeyboard) types |= WindowInsets.Type.ime();
                Insets safe = insets.getInsets(types);
                view.setPadding(horizontal + safe.left, vertical + safe.top,
                    horizontal + safe.right, vertical + safe.bottom);
                // The WebView already sits inside the safe viewport after this padding.
                return WindowInsets.CONSUMED;
            }

            view.setPadding(horizontal + insets.getSystemWindowInsetLeft(),
                vertical + insets.getSystemWindowInsetTop(), horizontal + insets.getSystemWindowInsetRight(),
                vertical + insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets().consumeDisplayCutout();
        });
        root.requestApplyInsets();
    }
}

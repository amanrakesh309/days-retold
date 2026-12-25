package com.twisteddiary.text;

/** Unicode/size validation only. Literal writer punctuation and control-like words stay literal. */
public final class PlainText {
    private PlainText() {}
    public static boolean valid(String value, int maxCodePoints) {
        if (value == null || value.isBlank() || value.codePointCount(0, value.length()) > maxCodePoints) return false;
        for (int index = 0; index < value.length(); index++) {
            char c = value.charAt(index);
            if ((c < 32 && c != '\t' && c != '\n' && c != '\r') || c == 127) return false;
            if (Character.isHighSurrogate(c)) {
                if (++index >= value.length() || !Character.isLowSurrogate(value.charAt(index))) return false;
            } else if (Character.isLowSurrogate(c)) return false;
        }
        return true;
    }
}

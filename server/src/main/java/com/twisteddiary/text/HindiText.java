package com.twisteddiary.text;

import java.util.Collection;
import java.util.regex.Pattern;

/** Reject an entirely English Hindi title, allowing an exact reviewed proper name. */
public final class HindiText {
    private HindiText() {}
    private static final Pattern LETTER = Pattern.compile("[\\p{IsDevanagari}&&\\p{L}]");
    public static boolean title(String text, Collection<String> names) {
        return LETTER.matcher(text).find() || names.contains(text.strip());
    }
}

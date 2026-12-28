package com.twisteddiary.translation;

import com.twisteddiary.story.StoryFailure;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;

/** Protect exact reviewed names with collision-free numeric slots, then require every slot back. */
public final class TranslationContent {
    private TranslationContent() {}
    private record Name(String literal, String slot) {}
    public static final class Prepared {
        private final List<Name> names;
        private final String title;
        private final String text;
        private Prepared(List<Name> names, String title, String text) { this.names = names; this.title = title; this.text = text; }
        public String title() { return title; }
        public String text() { return text; }
        public long units() { return (long) text.length() + (title == null ? 0 : title.length()); }
        public String restore(String translated, String input) {
            for (Name name : names) if (TranslationValidator.occurrences(input, name.slot()) != TranslationValidator.occurrences(translated, name.slot()))
                throw new StoryFailure(502, "INVALID_PROVIDER_RESPONSE", false);
            String result = translated;
            for (Name name : names) result = result.replace(name.slot(), name.literal());
            return result;
        }
    }
    public static Prepared prepare(Translator.Request request) {
        String visible = request.text() + "\n" + (request.title() == null ? "" : request.title());
        var names = new ArrayList<Name>(); long slot = 7_826_134_501L;
        for (String literal : request.preserveNames() == null ? List.<String>of() : request.preserveNames()) {
            while (visible.contains(Long.toString(slot))) slot++;
            names.add(new Name(literal, Long.toString(slot++)));
        }
        String text = mask(request.text(), names);
        String title = request.title() == null ? null : mask(request.title(), names);
        if (text.codePointCount(0, text.length()) > 1000 || title != null && title.codePointCount(0, title.length()) > 1000)
            throw new StoryFailure(422, "INVALID_TRANSLATION_REQUEST", false);
        return new Prepared(List.copyOf(names), title, text);
    }
    private static String mask(String text, List<Name> names) {
        if (names.isEmpty()) return text;
        String alternatives = names.stream().sorted(Comparator.comparingInt((Name name) -> name.literal().length()).reversed())
            .map(name -> Pattern.quote(name.literal())).collect(java.util.stream.Collectors.joining("|"));
        var matcher = Pattern.compile(alternatives).matcher(text);
        return matcher.replaceAll(match -> names.stream().filter(name -> name.literal().equals(match.group())).findFirst().orElseThrow().slot());
    }
}

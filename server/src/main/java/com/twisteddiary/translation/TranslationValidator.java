package com.twisteddiary.translation;

import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.text.PlainText;
import java.util.Set;
import java.util.ArrayList;
import java.util.List;
import tools.jackson.databind.JsonNode;

/** Only the displayed title, scene, matching names and language pair may leave the browser. */
public final class TranslationValidator {
    private TranslationValidator() {}
    public static Translator.Request request(byte[] bytes) {
        JsonNode value = new StoryPayloadValidator().json(bytes, false);
        if (!value.isObject() || value.size() < 3
                || !Set.of("text", "title", "preserveNames", "sourceLanguage", "targetLanguage").containsAll(value.propertyNames())) throw invalid();
        String text = clean(value.get("text"), 1000, false);
        Language source = language(value.get("sourceLanguage"));
        Language target = language(value.get("targetLanguage"));
        if (source == target) throw invalid();
        String title = value.has("title") ? clean(value.get("title"), 80, false) : null;
        List<String> names = null;
        if (value.has("preserveNames")) {
            var array = value.get("preserveNames");
            if (!array.isArray() || array.size() > 8) throw invalid();
            var selected = new ArrayList<String>();
            for (var name : array) {
                String literal = clean(name, 80, false);
                if (selected.contains(literal) || !(text.contains(literal) || title != null && title.contains(literal))) throw invalid();
                selected.add(literal);
            }
            names = List.copyOf(selected);
        }
        var result = new Translator.Request(text, source, target, title, names);
        TranslationContent.prepare(result); // Bound expanded provider inputs before admission or dispatch.
        return result;
    }
    public static Translator.Response response(Translator.Response value, Translator.Request request) {
        if (value == null) throw failure(true);
        String text = clean(value.text(), 4000, true);
        String title = request.title() == null ? null : clean(value.title(), 240, true);
        if (request.title() == null && value.title() != null) throw failure(true);
        if (title != null && !com.twisteddiary.language.LanguageSupport.title(title,request.targetLanguage(),request.preserveNames() == null ? List.of() : request.preserveNames())) throw failure(true);
        for (String name : request.preserveNames() == null ? List.<String>of() : request.preserveNames()) {
            if (occurrences(request.text(), name) != occurrences(text, name)
                    || title != null && occurrences(request.title(), name) != occurrences(title, name)) throw failure(true);
        }
        return new Translator.Response(text, title);
    }
    static int occurrences(String text, String literal) { return text == null ? 0 : (text.length() - text.replace(literal, "").length()) / literal.length(); }
    public static String clean(JsonNode value, int max, boolean upstream) {
        if (value == null || !value.isString()) throw failure(upstream);
        return clean(value.stringValue(), max, upstream);
    }
    public static String clean(String value, int max, boolean upstream) {
        if (!PlainText.valid(value, max)) throw failure(upstream);
        if (value.indexOf('<') >= 0 || value.indexOf('>') >= 0
                || value.matches("(?is).*\\[(?:LAUGH|CRY|SIGH|COUGH|happy|sad|angry|fear|confused|lust|whisper|shout)\\].*")) throw failure(upstream);
        return value;
    }
    private static Language language(JsonNode value) {
        if (value == null || !value.isString()) throw invalid();
        try {return com.twisteddiary.language.LanguageSupport.language(value.stringValue());}
        catch(IllegalArgumentException ignored){throw invalid();}
    }
    private static StoryFailure invalid() { return failure(false); }
    private static StoryFailure failure(boolean upstream) { return new StoryFailure(upstream ? 502 : 422, upstream ? "INVALID_PROVIDER_RESPONSE" : "INVALID_TRANSLATION_REQUEST", false); }
}

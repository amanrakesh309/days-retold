package com.twisteddiary.translation;

import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.text.PlainText;
import java.util.Set;
import tools.jackson.databind.JsonNode;

/** A translation command contains the displayed scene and its language pair only. */
public final class TranslationValidator {
    private TranslationValidator() {}
    public static Translator.Request request(byte[] bytes) {
        JsonNode value = new StoryPayloadValidator().json(bytes, false);
        if (!value.isObject() || value.size() != 3
                || !Set.of("text", "sourceLanguage", "targetLanguage").containsAll(value.propertyNames())) throw invalid();
        String text = clean(value.get("text"), 1000, false);
        Language source = language(value.get("sourceLanguage"));
        Language target = language(value.get("targetLanguage"));
        if (source == target) throw invalid();
        return new Translator.Request(text, source, target);
    }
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
        return switch (value.stringValue()) { case "en-IN" -> Language.EN_IN; case "hi-IN" -> Language.HI_IN; default -> throw invalid(); };
    }
    private static StoryFailure invalid() { return failure(false); }
    private static StoryFailure failure(boolean upstream) { return new StoryFailure(upstream ? 502 : 422, upstream ? "INVALID_PROVIDER_RESPONSE" : "INVALID_TRANSLATION_REQUEST", false); }
}

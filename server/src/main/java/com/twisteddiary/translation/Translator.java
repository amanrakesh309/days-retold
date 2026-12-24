package com.twisteddiary.translation;

import com.twisteddiary.story.StoryContracts.Language;

public interface Translator {
    record Request(String text, Language sourceLanguage, Language targetLanguage) {}
    record Response(String text) {}
    Response translate(Request request);
}

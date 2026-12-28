package com.twisteddiary.translation;

import com.twisteddiary.story.StoryContracts.Language;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

public interface Translator {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Request(String text, Language sourceLanguage, Language targetLanguage, String title, List<String> preserveNames) {
        public Request(String text, Language sourceLanguage, Language targetLanguage) { this(text, sourceLanguage, targetLanguage, null, null); }
    }
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Response(String text, String title) { public Response(String text) { this(text, null); } }
    Response translate(Request request);
}

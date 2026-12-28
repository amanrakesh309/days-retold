package com.twisteddiary.story;

import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import static org.junit.jupiter.api.Assertions.*;

class StoryLanguageSchemaTest {
    private Request request(Language language, String name) {
        return new Request("A fictional choice.", Style.FANTASY, language,
            new Context("A fictional city.", name, List.of(), null, null, null));
    }
    private boolean accepts(JsonNode field, String value) {
        return !field.has("pattern") || Pattern.compile(field.get("pattern").stringValue()).matcher(value).find();
    }
    @Test void hindiModelSchemaRejectsEnglishSceneAndBookTitlesBeforeGeneration() {
        var properties = StoryResponseSchema.forRequest(request(Language.HI_IN, null)).get("properties");
        for (var field : List.of(properties.get("title"), properties.at("/proposal/properties/bookTitle"))) {
            assertFalse(accepts(field, "The Waiting Gate"));
            assertTrue(accepts(field, "अनभेजा प्रस्ताव"));
            assertTrue(accepts(field, "Blue Door का रहस्य"));
        }
    }
    @Test void anExactReviewedLatinNameRemainsAllowedButCannotInjectARegex() {
        var properties = StoryResponseSchema.forRequest(request(Language.HI_IN, "Blue Door (Studio)+[I]")).get("properties");
        for (var field : List.of(properties.get("title"), properties.at("/proposal/properties/bookTitle"))) {
            assertTrue(accepts(field, "Blue Door (Studio)+[I]"));
            assertFalse(accepts(field, "Blue Door StudioI"));
            assertFalse(accepts(field, "Another English Heading"));
        }
    }
    @Test void languageSpecialisationDoesNotLeakIntoTheSharedEnglishSchema() {
        StoryResponseSchema.forRequest(request(Language.HI_IN, "Blue Door"));
        var properties = StoryResponseSchema.forRequest(request(Language.EN_IN, null)).get("properties");
        assertTrue(accepts(properties.get("title"), "The Waiting Gate"));
        assertTrue(accepts(properties.at("/proposal/properties/bookTitle"), "The Unwritten Road"));
    }
}

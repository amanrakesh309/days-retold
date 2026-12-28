package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class StoryLanguageErrorTest {
    @Test void identifiesOnlyTheSceneTitleWhenItsHindiScriptIsMissing() {
        check("The Unsent Proposal", "दीपों का नगर", "title", "story title");
    }

    @Test void identifiesTheBookTitleWithoutBlamingAValidHindiSceneTitle() {
        check("अनभेजा प्रस्ताव", "The City of Lanterns", "proposal.bookTitle", "book title");
    }

    private void check(String title, String bookTitle, String field, String description) {
        var request = new Request("मैंने प्रस्ताव नहीं भेजा।", Style.FANTASY, Language.HI_IN,
            new Context("A fictional city.", null, List.of(), null, null, null));
        String json = "{\"title\":\"" + title + "\",\"scene\":\"यात्री ने प्रस्ताव नहीं भेजा।\","
            + "\"proposal\":{\"bookTitle\":\"" + bookTitle + "\",\"alias\":\"यात्री\",\"detail\":null,"
            + "\"recap\":\"प्रस्ताव अनभेजा रहा।\",\"thread\":null}}";
        var failure = assertThrows(StoryFailure.class, () -> new StoryPayloadValidator()
            .response(json.getBytes(StandardCharsets.UTF_8), request));
        var response = new ApiExceptionHandler().story(failure, new MockHttpServletRequest());
        assertThat(response.getStatusCode().value()).isEqualTo(502);
        assertThat(response.getBody().code()).isEqualTo("STORY_LANGUAGE_MISMATCH");
        assertThat(response.getBody().retryable()).isFalse();
        assertThat(response.getHeaders().getFirst("X-Validation-Field")).isEqualTo(field);
        assertThat(response.getHeaders().getCacheControl()).isEqualTo("no-store");
        assertThat(response.getBody().message()).contains(description, "previous take are unchanged")
            .doesNotContain(title, bookTitle, "यात्री", "प्रस्ताव");
        assertThat(failure.getCause()).isNull();
    }
}

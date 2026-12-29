package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.*;
import static org.junit.jupiter.api.Assertions.assertThrows;
import com.twisteddiary.story.*;
import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class StoryMeaningErrorTest {
    @Test void explainsTheMeaningFailureWithoutExposingEitherPassage() {
        var request = new Request("मैंने प्रस्ताव नहीं भेजा।", Style.FANTASY, Language.HI_IN,
            new Context("A fictional city.", null, List.of(), null, null, null));
        var response = new Response("अनभेजा प्रस्ताव", "माया प्रस्ताव नहीं भेजेगी।", List.of(),
            new Proposal("दीपों का नगर", null, null, "माया प्रस्ताव नहीं भेजेगी।", null));
        var failure = assertThrows(StoryFailure.class, () -> new StoryPayloadValidator().response(response, request));
        var error = new ApiExceptionHandler().story(failure, new MockHttpServletRequest());
        assertThat(error.getStatusCode().value()).isEqualTo(502);
        assertThat(error.getBody().code()).isEqualTo("STORY_MEANING_CHANGED");
        assertThat(error.getBody().retryable()).isFalse();
        assertThat(error.getBody().message()).contains("past-tense meaning", "previous take are unchanged")
            .doesNotContain("माया", "प्रस्ताव", "भेजा", "भेजेगी");
        assertThat(error.getHeaders().getCacheControl()).isEqualTo("no-store");
        assertThat(error.getHeaders().getFirst("X-Validation-Field")).isNull();
    }
}

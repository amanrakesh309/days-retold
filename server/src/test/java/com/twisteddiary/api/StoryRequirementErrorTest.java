package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import com.twisteddiary.story.StoryFailure;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class StoryRequirementErrorTest {
    @Test void unmetRequirementHasSafeNonRetryableReviewMessage() {
        var response = new ApiExceptionHandler().story(new StoryFailure(502, "STORY_REQUIREMENT_UNMET", false), new MockHttpServletRequest());
        assertThat(response.getStatusCode().value()).isEqualTo(502);
        assertThat(response.getHeaders().getCacheControl()).isEqualTo("no-store");
        assertThat(response.getBody().code()).isEqualTo("STORY_REQUIREMENT_UNMET");
        assertThat(response.getBody().retryable()).isFalse();
        assertThat(response.getBody().message()).contains("detail you required", "previous take are unchanged", "Review before another attempt");
    }
}

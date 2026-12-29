package com.twisteddiary.story;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class InputLimitsTest {
    private final StoryPayloadValidator validator = new StoryPayloadValidator();
    private byte[] request(int excerpt, int setting) {
        return ("{\"excerpt\":\"" + "क".repeat(excerpt) + "\",\"style\":\"fantasy\",\"language\":\"hi-IN\",\"context\":{\"setting\":\"" + "🌿".repeat(setting) + "\"}}").getBytes(StandardCharsets.UTF_8);
    }
    @Test void acceptsFiveHundredUnicodeWorldCharactersButKeepsTheExcerptBoundary() {
        var result = validator.request(request(2000, 500));
        assertThat(result.context().setting().codePointCount(0, result.context().setting().length())).isEqualTo(500);
        assertThatThrownBy(() -> validator.request(request(2000, 501))).isInstanceOf(StoryFailure.class);
        assertThatThrownBy(() -> validator.request(request(2001, 500))).isInstanceOf(StoryFailure.class);
    }
}

package com.twisteddiary.story;

import static org.assertj.core.api.Assertions.*;
import static org.junit.jupiter.api.DynamicTest.dynamicTest;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;
import tools.jackson.databind.json.JsonMapper;

class StoryQualityTest {
    @TestFactory Stream<DynamicTest> reviewedResponseQuality() throws Exception {
        var mapper = JsonMapper.builder().build();
        var cases = mapper.readTree(Files.readString(Path.of("../fixtures/story-quality-v1.json"))).get("cases");
        return StreamSupport.stream(cases.spliterator(), false).map(test -> dynamicTest(test.path("id").stringValue(), () -> {
            var validator = new StoryPayloadValidator();
            var request = validator.request(test.get("request").toString().getBytes(StandardCharsets.UTF_8));
            byte[] response = test.get("response").toString().getBytes(StandardCharsets.UTF_8);
            if (test.get("error").isNull()) {
                var result = validator.response(response, request);
                assertThat(result.scene()).isEqualTo(test.at("/response/scene").stringValue());
                assertThat(result.cues()).hasSize(test.at("/response/cues").size());
                if (result.proposal() != null) assertThat(result.proposal().recap()).isEqualTo(test.at("/response/proposal/recap").stringValue());
            } else {
                assertThatThrownBy(() -> validator.response(response, request)).isInstanceOfSatisfying(StoryFailure.class, failure -> {
                    assertThat(failure.status()).isEqualTo(502);
                    assertThat(failure.code()).isEqualTo(test.get("error").stringValue());
                    assertThat(failure.retryable()).isFalse();
                    assertThat(failure.getCause()).isNull();
                    assertThat(failure.toString()).doesNotContain("keeper", "writer", "कहानी");
                });
            }
        }));
    }
}

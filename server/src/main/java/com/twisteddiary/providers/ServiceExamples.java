package com.twisteddiary.providers;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Shared, bundled fictional pairs. An unsupported passage has no fixture translation. */
final class ServiceExamples {
    record Pair(String en, String hi) {}
    static final ServiceExamples BUNDLED = load();
    final String transcript;
    final List<Pair> translations;
    private ServiceExamples(String transcript, List<Pair> translations) {
        this.transcript = transcript;
        this.translations = List.copyOf(translations);
    }
    private static ServiceExamples load() {
        try (var stream = new ClassPathResource("fixtures/service-examples.json").getInputStream()) {
            JsonNode fixture = JsonMapper.builder().build().readTree(stream);
            if (fixture.path("schemaVersion").intValue() != 1 || !fixture.path("translations").isArray()
                    || !fixture.at("/transcription/transcript").isString()) throw new IllegalArgumentException();
            var pairs = new ArrayList<Pair>();
            for (var pair : fixture.path("translations")) {
                if (!pair.path("en").isString() || !pair.path("hi").isString()) throw new IllegalArgumentException();
                pairs.add(new Pair(pair.get("en").stringValue(), pair.get("hi").stringValue()));
            }
            return new ServiceExamples(fixture.at("/transcription/transcript").stringValue(), pairs);
        } catch (IOException | RuntimeException ignored) {
            throw new IllegalStateException("The fictional service examples are unavailable.");
        }
    }
}

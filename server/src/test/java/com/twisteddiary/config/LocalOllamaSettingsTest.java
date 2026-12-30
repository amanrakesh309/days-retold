package com.twisteddiary.config;

import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

class LocalOllamaSettingsTest {
    @Test void onlyManifestModelsCanBeSelectedAndDefaultStaysQwen() throws Exception {
        assertThat(new LocalOllamaSettings(new MockEnvironment()).model()).isEqualTo("qwen3:8b");
        try (var stream = new ClassPathResource("contracts/local-story-models.json").getInputStream()) {
            var manifest = JsonMapper.builder().build().readTree(stream);
            for (var model : manifest.get("models")) {
                var selected = new LocalOllamaSettings(new MockEnvironment().withProperty("twisted-diary.ollama.model", model.stringValue()));
                assertThat(selected.model()).isEqualTo(model.stringValue());
                assertThat(selected.baseUrl().toString()).isEqualTo("http://127.0.0.1:11434");
            }
        }
        for (String invalid : new String[]{"", "unknown:latest", "qwen3:8b-cloud", "https://example.invalid/model", " muse-glimmer-1.5:30b"}) {
            assertThatThrownBy(() -> new LocalOllamaSettings(new MockEnvironment().withProperty("twisted-diary.ollama.model", invalid)))
                    .isInstanceOf(IllegalStateException.class).hasMessage("Choose an explicitly approved local story model.");
        }
    }
}

package com.twisteddiary.config;

import java.net.URI;
import java.util.Set;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Explicit approved model and loopback route; this class creates no client or request. */
@Component
public final class LocalOllamaSettings {
    private final URI baseUrl;
    private final String model;

    public LocalOllamaSettings(Environment environment) {
        JsonNode models;
        try (var stream = new ClassPathResource("contracts/local-story-models.json").getInputStream()) {
            models = JsonMapper.builder().build().readTree(stream);
        } catch (java.io.IOException ignored) {
            throw new IllegalStateException("The approved local model list is unavailable.");
        }
        model = environment.getProperty("twisted-diary.ollama.model", models.get("defaultModel").stringValue());
        boolean approved = false;
        for (JsonNode value : models.get("models")) if (value.stringValue().equals(model)) approved = true;
        if (!approved) throw new IllegalStateException("Choose an explicitly approved local story model.");
        baseUrl = URI.create(environment.getProperty("twisted-diary.ollama.base-url", "http://127.0.0.1:11434"));
        if (!"http".equals(baseUrl.getScheme()) || !Set.of("127.0.0.1", "[::1]").contains(baseUrl.getHost())
                || baseUrl.getUserInfo() != null || baseUrl.getQuery() != null || baseUrl.getFragment() != null
                || !(baseUrl.getPath().isEmpty() || baseUrl.getPath().equals("/"))) {
            throw new IllegalStateException("Ollama must use an HTTP loopback IP address with no extra URL fields.");
        }
    }

    public URI baseUrl() { return baseUrl; }
    public String model() { return model; }
}

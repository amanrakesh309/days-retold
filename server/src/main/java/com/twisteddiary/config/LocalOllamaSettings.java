package com.twisteddiary.config;

import java.net.URI;
import java.util.Set;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/** Configuration prepared for P2. This class neither creates a client nor makes requests. */
@Component
public final class LocalOllamaSettings {
    private final URI baseUrl;

    public LocalOllamaSettings(Environment environment) {
        baseUrl = URI.create(environment.getProperty("twisted-diary.ollama.base-url", "http://127.0.0.1:11434"));
        if (!"http".equals(baseUrl.getScheme()) || !Set.of("127.0.0.1", "[::1]").contains(baseUrl.getHost())
                || baseUrl.getUserInfo() != null || baseUrl.getQuery() != null || baseUrl.getFragment() != null
                || !(baseUrl.getPath().isEmpty() || baseUrl.getPath().equals("/"))) {
            throw new IllegalStateException("Ollama must use an HTTP loopback IP address with no extra URL fields.");
        }
    }

    public URI baseUrl() { return baseUrl; }
    public String model() { return "qwen3:8b"; }
}

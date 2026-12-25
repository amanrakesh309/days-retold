package com.twisteddiary.api;

import com.twisteddiary.config.BulbulFoundation;
import com.twisteddiary.config.RuntimeMode;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public final class FoundationController {
    private final RuntimeMode runtime;
    private final BulbulFoundation bulbul;

    public FoundationController(RuntimeMode runtime, BulbulFoundation bulbul) {
        this.runtime = runtime;
        this.bulbul = bulbul;
    }

    public record Health(String status) {}

    @GetMapping("/health")
    public Health health() { return new Health("UP"); }

    @GetMapping("/capabilities")
    public Capabilities capabilities() {
        String provider = switch (runtime.profile()) { case "mock" -> "fixture"; case "local" -> "ollama"; default -> "disabled"; };
        String model = switch (runtime.profile()) { case "mock" -> "fixture-v1"; case "local" -> "qwen3:8b"; default -> "sarvam-105b"; };
        return new Capabilities(1, runtime.profile(), runtime.effectiveMode(), runtime.profile().equals("sarvam") ? List.of() : List.of("stories", "transcriptions", "translations"), List.of("en-IN", "hi-IN"),
                null, new Capabilities.Story(provider, model, !runtime.profile().equals("sarvam")),
                new Capabilities.Narration(bulbul.capabilitiesVersion(), bulbul.model(), false, true,
                        false, bulbul.rulesVersion(), null, bulbul.maxPartCharacters(), bulbul.maxParts(),
                        List.of(), new Capabilities.Defaults(null, null), "disabled", false));
    }
}

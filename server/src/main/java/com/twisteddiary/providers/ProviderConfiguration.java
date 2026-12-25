package com.twisteddiary.providers;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.config.LocalOllamaSettings;
import java.time.Duration;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods=false)
public class ProviderConfiguration {
    @Bean StoryGenerator storyGenerator(RuntimeMode runtime, LocalOllamaSettings settings) {
        return switch (runtime.profile()) {
            case "mock" -> new FictionalProviders.Story();
            case "local" -> new OllamaStoryGenerator(settings, Duration.ofSeconds(60));
            default -> new DisabledProviders.Story();
        };
    }
    @Bean Transcriber transcriber(RuntimeMode runtime) {
        return runtime.profile().equals("sarvam") ? new DisabledProviders.Transcription() : new FictionalProviders.Transcription();
    }
    @Bean Translator translator(RuntimeMode runtime) {
        return runtime.profile().equals("sarvam") ? new DisabledProviders.Translation() : new FictionalProviders.Translation();
    }
    @Bean Narrator narrator(RuntimeMode runtime) {
        return runtime.profile().equals("sarvam") ? new DisabledProviders.Narration() : new FictionalProviders.NoApprovedAudio();
    }
}

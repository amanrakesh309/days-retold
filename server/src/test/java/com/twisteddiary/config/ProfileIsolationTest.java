package com.twisteddiary.config;

import static org.assertj.core.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.TwistedDiaryApplication;
import com.twisteddiary.providers.DisabledProviders;
import com.twisteddiary.providers.FictionalProviders;
import com.twisteddiary.providers.ProviderConfiguration;
import com.twisteddiary.providers.OllamaStoryGenerator;
import com.twisteddiary.providers.ProviderUnavailableException;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;
import java.net.InetSocketAddress;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.web.client.RestClient;

class ProfileIsolationTest {
    private ApplicationContextRunner runner() {
        return new ApplicationContextRunner()
                .withUserConfiguration(RuntimeMode.class, LocalOllamaSettings.class, BulbulFoundation.class, ProviderConfiguration.class)
                .withInitializer(context -> context.getEnvironment().setDefaultProfiles("mock"))
                .withPropertyValues("SARVAM_API_KEY=fictional-not-a-key", "twisted-diary.bulbul.enabled=true",
                        "SARVAM_ENABLED=true", "BULBUL_ENABLED=true");
    }

    @Test void mockCreatesExactlyOneFictionalProviderPerInterfaceAndNoHttpClients() {
        runner().run(context -> {
            assertThat(context).hasNotFailed().hasSingleBean(StoryGenerator.class).hasSingleBean(Transcriber.class)
                    .hasSingleBean(Translator.class).hasSingleBean(Narrator.class).doesNotHaveBean(RestClient.class);
            assertThat(context.getBean(StoryGenerator.class)).isInstanceOf(FictionalProviders.Story.class);
            assertThat(context.getBean(Narrator.class)).isInstanceOf(FictionalProviders.NoApprovedAudio.class);
            assertThat(context.getBean(BulbulFoundation.class).enabled()).isFalse();
            assertThat(context.getBean(RuntimeMode.class).profile()).isEqualTo("mock");
        });
    }

    @Test void sarvamMissingConfigurationRemainsRestrictedEvenWhenEnableFlagsAreSet() {
        runner().withPropertyValues("spring.profiles.active=sarvam").run(context -> {
            assertThat(context).hasNotFailed().doesNotHaveBean(RestClient.class);
            assertThat(context.getBean(RuntimeMode.class).effectiveMode()).isEqualTo("restricted");
            assertThat(context.getBean(RuntimeMode.class).paidAvailable()).isFalse();
            assertThat(context.getBean(BulbulFoundation.class).enabled()).isFalse();
            assertThat(context.getBean(StoryGenerator.class)).isInstanceOf(DisabledProviders.Story.class);
            assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(null)).isInstanceOf(ProviderUnavailableException.class);
            assertThatThrownBy(() -> context.getBean(Narrator.class).narrate(null)).isInstanceOf(ProviderUnavailableException.class);
        });
    }

    @Test void localCreatesOnlyTheLoopbackAdapterAndMakesNoStartupRequest() throws Exception {
        AtomicInteger requests = new AtomicInteger();
        HttpServer stub = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        stub.createContext("/", exchange -> { requests.incrementAndGet(); exchange.sendResponseHeaders(503, -1); exchange.close(); });
        stub.start();
        try {
            runner().withPropertyValues("spring.profiles.active=local", "twisted-diary.ollama.base-url=http://127.0.0.1:" + stub.getAddress().getPort())
                    .run(context -> {
                        assertThat(context).hasNotFailed().doesNotHaveBean(RestClient.class);
                        assertThat(context.getBean(RuntimeMode.class).effectiveMode()).isEqualTo("local");
                        assertThat(context.getBean(LocalOllamaSettings.class).model()).isEqualTo("qwen3:8b");
                        assertThat(context.getBean(StoryGenerator.class)).isInstanceOf(OllamaStoryGenerator.class);
                    });
            assertThat(requests).hasValue(0);
        } finally { stub.stop(0); }
    }

    @Test void conflictingAndUnknownProfilesAreRejected() {
        for (String profiles : new String[]{"mock,local", "mock,sarvam", "local,sarvam", "mock,local,sarvam", "production"}) {
            runner().withPropertyValues("spring.profiles.active=" + profiles).run(context -> {
                assertThat(context).hasFailed();
                assertThat(context.getStartupFailure()).hasRootCauseMessage("Select exactly one supported profile: mock, local or sarvam.");
            });
        }
    }

    @Test void additionalProfileCannotBypassConflictingProfileRejection() {
        SpringApplication application = new SpringApplication(TwistedDiaryApplication.class);
        application.setWebApplicationType(WebApplicationType.NONE);
        application.setAdditionalProfiles("local");
        application.setLogStartupInfo(false);
        application.setDefaultProperties(Map.of("spring.profiles.active", "mock", "spring.main.banner-mode", "off"));
        assertThatThrownBy(application::run).hasRootCauseMessage("Select exactly one supported profile: mock, local or sarvam.");
    }

    @Test void nonLoopbackOllamaAndCredentialBearingUrlsAreRejected() {
        for (String url : new String[]{"https://example.invalid", "http://192.168.1.2:11434", "http://user:password@127.0.0.1:11434", "http://127.0.0.1:11434/?query=value"}) {
            runner().withPropertyValues("twisted-diary.ollama.base-url=" + url).run(context -> assertThat(context).hasFailed());
        }
    }
}

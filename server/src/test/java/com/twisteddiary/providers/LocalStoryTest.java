package com.twisteddiary.providers;

import static org.assertj.core.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.config.LocalOllamaSettings;
import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryGenerator;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class LocalStoryTest {
    HttpServer stub;
    AtomicInteger requests = new AtomicInteger();
    AtomicInteger status = new AtomicInteger(200);
    java.util.concurrent.atomic.AtomicBoolean chunked = new java.util.concurrent.atomic.AtomicBoolean();
    AtomicReference<String> body = new AtomicReference<>();
    AtomicReference<String> sent = new AtomicReference<>();
    AtomicReference<String> authorization = new AtomicReference<>();
    AtomicReference<String> path = new AtomicReference<>();
    JsonMapper mapper = JsonMapper.builder().build();
    static final String CORE = "{\"title\":\"A Lantern\",\"scene\":\"The traveller found a lantern. It lit the way.\",\"proposal\":{\"bookTitle\":null,\"alias\":null,\"detail\":null,\"recap\":\"A lantern was found.\",\"thread\":null}}";
    @BeforeEach void start() throws Exception {
        body.set(envelope(CORE, "stop"));
        stub = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        stub.createContext("/", exchange -> {
            requests.incrementAndGet(); path.set(exchange.getRequestURI().getPath());
            sent.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
            if (status.get() == 302) exchange.getResponseHeaders().set("Location", "http://127.0.0.1:" + stub.getAddress().getPort() + "/redirect-target");
            byte[] bytes = body.get().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(status.get(), chunked.get() ? 0 : bytes.length);
            exchange.getResponseBody().write(bytes); exchange.close();
        });
        stub.start();
    }
    @AfterEach void stop() { stub.stop(0); }
    String envelope(String content, String finish) {
        return mapper.writeValueAsString(java.util.Map.of("id", "fictional-operation", "object", "chat.completion", "created", 1, "model", "qwen3:8b", "choices", java.util.List.of(java.util.Map.of("index", 0, "finish_reason", finish,
                "message", java.util.Map.of("role", "assistant", "content", content)))));
    }
    ApplicationContextRunner runner() {
        return new ApplicationContextRunner().withUserConfiguration(RuntimeMode.class, LocalOllamaSettings.class, ProviderConfiguration.class)
                .withPropertyValues("spring.profiles.active=local", "twisted-diary.ollama.base-url=http://127.0.0.1:" + stub.getAddress().getPort(),
                        "SARVAM_API_KEY=fictional-not-a-key", "SARVAM_ENABLED=true");
    }
    StoryContracts.Request fantasy() {
        return new StoryContracts.Request("Only the reviewed fictional excerpt.", StoryContracts.Style.FANTASY, StoryContracts.Language.EN_IN,
                new StoryContracts.Context("Floating letters.", null, java.util.List.of(), null, null, null));
    }
    @Test void localUsesOnlyFixedLoopbackEndpointAndStructuredDataWithoutExcludedMarker() {
        runner().run(context -> {
            var result = context.getBean(StoryGenerator.class).generate(fantasy());
            assertThat(result.title()).isEqualTo("A Lantern");
            assertThat(requests).hasValue(1);
            assertThat(path.get()).isEqualTo("/v1/chat/completions");
            assertThat(authorization.get()).isNull();
            JsonNode payload = mapper.readTree(sent.get());
            assertThat(payload.get("model").stringValue()).isEqualTo("qwen3:8b");
            assertThat(payload.get("stream").booleanValue()).isFalse();
            assertThat(payload.at("/response_format/type").stringValue()).isEqualTo("json_schema");
            assertThat(payload.at("/response_format/json_schema/strict").booleanValue()).isTrue();
            assertThat(payload.at("/response_format/json_schema/schema/type").stringValue()).isEqualTo("object");
            assertThat(payload.at("/messages/0/content").stringValue()).contains("third person", "data", "fantasy");
            assertThat(payload.at("/messages/0/content").stringValue()).contains(
                    "Mentioning the name only in scene or recap does not fill proposal.detail.",
                    "Do not use detail:null in that case.", "Before returning JSON, check",
                    "Use detail:null when there is no useful new or updated detail");
            JsonNode data = mapper.readTree(payload.at("/messages/1/content").stringValue());
            assertThat(data.get("excerpt").stringValue()).isEqualTo("Only the reviewed fictional excerpt.");
            assertThat(data.at("/context/setting").stringValue()).isEqualTo("Floating letters.");
            assertThat(sent.get()).doesNotContain("EXCLUDED_FICTIONAL_MARKER", "fictional-not-a-key", "Authorization");
        });
    }
    @Test void comedyPayloadContainsNoWorldOrMemoryEvenWithAContextOnTheInternalDto() {
        body.set(envelope("{\"title\":\"Another task\",\"scene\":\"The writer finished. The list disagreed.\",\"proposal\":null}", "stop"));
        runner().run(context -> {
            var f = fantasy();
            context.getBean(StoryGenerator.class).generate(new StoryContracts.Request(f.excerpt(), StoryContracts.Style.COMEDY, f.language(), f.context()));
            JsonNode payload = mapper.readTree(sent.get());
            JsonNode data = mapper.readTree(payload.at("/messages/1/content").stringValue());
            assertThat(data.propertyNames()).containsExactlyInAnyOrder("excerpt", "style", "language");
            assertThat(data.toString()).doesNotContain("Floating letters.", "\"facts\"", "\"recap\"");
        });
    }
    @Test void explicitApprovedModelUsesItsOwnRequestAndResponseMetadataWithoutFallback() {
        String selected = "muse-glimmer-1.5:30b";
        body.set(envelope(CORE, "stop").replace("qwen3:8b", selected));
        runner().withPropertyValues("twisted-diary.ollama.model=" + selected).run(context -> {
            assertThat(context.getBean(LocalOllamaSettings.class).model()).isEqualTo(selected);
            assertThat(context.getBean(StoryGenerator.class).generate(fantasy()).title()).isEqualTo("A Lantern");
            assertThat(mapper.readTree(sent.get()).get("model").stringValue()).isEqualTo(selected);
            body.set(envelope(CORE, "stop"));
            assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                    .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(502));
            assertThat(requests).hasValue(2);
        });
    }
    @Test void forwardsOnlyReviewedBoundedOpeningAndResolvedHistoryInTheContinuationSchema() {
        body.set(envelope(CORE, "stop"));
        var history = new StoryContracts.Context("A fictional city.", "Traveller", List.of(), "A gate was chosen.", "What waits?", null, null,
                List.of(new StoryContracts.RecentChapter("The Gate", "A gate creaked beside the road.")), List.of("Which gate?"));
        runner().run(context -> {
            context.getBean(StoryGenerator.class).generate(new StoryContracts.Request("A fictional lamp.", StoryContracts.Style.FANTASY, StoryContracts.Language.EN_IN, history));
            JsonNode payload = mapper.readTree(sent.get());
            JsonNode data = mapper.readTree(payload.at("/messages/1/content").stringValue());
            assertThat(data.at("/context/recentChapters/0/opening").asString()).isEqualTo("A gate creaked beside the road.");
            assertThat(data.at("/context/resolvedThreads/0").asString()).isEqualTo("Which gate?");
            assertThat(payload.at("/response_format/json_schema/schema/properties/proposal/required").toString()).contains("resolvesPreviousThread");
            assertThat(requests).hasValue(1);
        });
    }
    @Test void invalidOrTruncatedOutputNeverBecomesAStoryAndNeverRetries() {
        for (String invalid : new String[]{envelope("not JSON", "stop"), envelope(CORE, "length"), "{broken",
                envelope(CORE, "stop").replace("qwen3:8b", "a-different-model"),
                envelope(CORE.replace("\"title\":\"A Lantern\"", "\"title\":42"), "stop"),
                envelope(CORE.replace("The traveller", "<whisper>The traveller"), "stop"),
                envelope(CORE.replace("\"alias\":null", "\"alias\":\"\""), "stop"),
                envelope(CORE.replace("\"proposal\":{", "\"unexpected\":1,\"proposal\":{"), "stop"),
                envelope(CORE.replace("It lit the way.", "x".repeat(801)), "stop"),
                "x".repeat(65537)}) {
            body.set(invalid); int before = requests.get();
            runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                    .isInstanceOfSatisfying(StoryFailure.class, f -> { assertThat(f.status()).isEqualTo(502); assertThat(f.getMessage()).isEqualTo("INVALID_PROVIDER_RESPONSE"); }));
            assertThat(requests.get() - before).isEqualTo(1);
        }
    }
    @Test void invalidCueSetDropsAsAUnitWhileValidProseSurvives() {
        for (String cues : new String[]{"[{\"sentence\":8,\"emotion\":\"whisper\",\"soundAfter\":null}]",
                "[{\"sentence\":0,\"emotion\":\"unknown\",\"soundAfter\":null}]",
                "[{\"sentence\":0,\"emotion\":\"WHISPER\",\"soundAfter\":null}]", "null",
                "[{\"sentence\":0,\"emotion\":null,\"soundAfter\":null},{\"sentence\":0,\"emotion\":null,\"soundAfter\":null}]"}) {
            body.set(envelope(CORE.substring(0, CORE.length()-1) + ",\"cues\":" + cues + "}", "stop"));
            runner().run(context -> {
                var result = context.getBean(StoryGenerator.class).generate(fantasy());
                assertThat(result.scene()).isEqualTo("The traveller found a lantern. It lit the way.");
                assertThat(result.cues()).isEmpty();
            });
        }
        body.set(envelope(CORE.substring(0, CORE.length()-1) + ",\"cues\":[{\"sentence\":1,\"emotion\":\"whisper\",\"soundAfter\":null}]}", "stop"));
        runner().run(context -> assertThat(context.getBean(StoryGenerator.class).generate(fantasy()).cues()).hasSize(1));
    }
    @Test void boundedReadTimeoutCoversAStalledBodyAndNeverRetries() throws Exception {
        stub.removeContext("/");
        stub.createContext("/", exchange -> {
            requests.incrementAndGet(); exchange.getRequestBody().readAllBytes();
            exchange.sendResponseHeaders(200, 1000);
            exchange.getResponseBody().write('{'); exchange.getResponseBody().flush();
            try { Thread.sleep(500); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            exchange.close();
        });
        var environment = new org.springframework.mock.env.MockEnvironment().withProperty("twisted-diary.ollama.base-url", "http://127.0.0.1:" + stub.getAddress().getPort());
        var local = new OllamaStoryGenerator(new LocalOllamaSettings(environment), java.time.Duration.ofMillis(100));
        long started = System.nanoTime();
        assertThatThrownBy(() -> local.generate(fantasy())).isInstanceOfSatisfying(StoryFailure.class, failure -> {
            assertThat(failure.status()).isEqualTo(504);
            assertThat(failure.code()).isEqualTo("LOCAL_MODEL_TIMEOUT");
        });
        assertThat(java.time.Duration.ofNanos(System.nanoTime() - started)).isLessThan(java.time.Duration.ofSeconds(2));
        assertThat(requests).hasValue(1);
    }
    @Test void aStoppedLocalModelHasNoCloudOrFixtureFallback() {
        stub.stop(0);
        runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                .isInstanceOfSatisfying(StoryFailure.class, failure -> {
                    assertThat(failure.status()).isEqualTo(503);
                    assertThat(failure.code()).isEqualTo("LOCAL_MODEL_UNAVAILABLE");
                }));
        assertThat(requests).hasValue(0);
    }
    @Test void unknownLengthResponsesAreStillBoundedAndPartialBodiesNeverBecomeStories() {
        chunked.set(true); body.set("x".repeat(65537));
        runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(502)));
        assertThat(requests).hasValue(1);
        stub.removeContext("/");
        stub.createContext("/", exchange -> {
            requests.incrementAndGet(); exchange.getRequestBody().readAllBytes();
            exchange.sendResponseHeaders(200, 1000);
            exchange.getResponseBody().write('{'); exchange.close();
        });
        runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(502)));
        assertThat(requests).hasValue(2);
    }
    @Test void escapedProviderControlsAreRejectedWithoutRetryOrProseRepair() {
        var content = mapper.readTree(CORE).deepCopy();
        ((tools.jackson.databind.node.ObjectNode) content).put("scene", "The traveller paused." + (char) 0 + "A lantern glowed.");
        body.set(envelope(mapper.writeValueAsString(content), "stop"));
        runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy()))
                .isInstanceOfSatisfying(StoryFailure.class, failure -> {
                    assertThat(failure.status()).isEqualTo(502);
                    assertThat(failure.code()).isEqualTo("INVALID_PROVIDER_RESPONSE");
                }));
        assertThat(requests).hasValue(1);
    }
    @Test void redirectsAndProviderErrorsNeverFollowRetryOrFallback() {
        for (int value : new int[]{201, 302, 400, 404, 500, 503}) {
            status.set(value); int before = requests.get();
            runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(fantasy())).isInstanceOf(StoryFailure.class));
            assertThat(requests.get() - before).isEqualTo(1);
        }
    }
    @Test void explicitRequiredDetailSpecializesLocalSchemaAndRejectsUnmetOutputWithoutRetry() {
        var request = new StoryContracts.Request("I chose the Blue Door.", StoryContracts.Style.FANTASY, StoryContracts.Language.EN_IN,
                new StoryContracts.Context("A fictional city.", null, java.util.List.of(), null, null, null,
                        new StoryContracts.RequiredDetail(StoryContracts.FactKind.PLACE, "Blue Door")));
        String valid = "{\"title\":\"A fictional choice\",\"scene\":\"The traveller chose the Blue Door.\",\"proposal\":{\"bookTitle\":null,\"alias\":null,\"detail\":{\"kind\":\"place\",\"name\":\"Blue Door\",\"fact\":\"It was chosen.\"},\"recap\":\"The Blue Door was chosen.\",\"thread\":null}}";
        for (String content : new String[]{valid.replace("{\"kind\":\"place\",\"name\":\"Blue Door\",\"fact\":\"It was chosen.\"}", "null"),
                valid.replace("\"kind\":\"place\"", "\"kind\":\"object\""),
                valid.replace("\"name\":\"Blue Door\"", "\"name\":\"Another Door\""),
                valid.replace("The traveller chose the Blue Door.", "The traveller waited."),
                valid.replace("It was chosen.", "...—?!")}) {
            body.set(envelope(content, "stop"));
            int before = requests.get();
            runner().run(context -> assertThatThrownBy(() -> context.getBean(StoryGenerator.class).generate(request))
                    .isInstanceOfSatisfying(StoryFailure.class, failure -> {
                        assertThat(failure.code()).isEqualTo("STORY_REQUIREMENT_UNMET");
                        assertThat(failure.status()).isEqualTo(502); assertThat(failure.retryable()).isFalse();
                    }));
            assertThat(requests.get() - before).isEqualTo(1);
        }
        body.set(envelope(valid, "stop"));
        runner().run(context -> assertThat(context.getBean(StoryGenerator.class).generate(request).proposal().detail().name()).isEqualTo("Blue Door"));
        JsonNode payload = mapper.readTree(sent.get());
        JsonNode detail = payload.at("/response_format/json_schema/schema/properties/proposal/properties/detail");
        assertThat(detail.path("type").asString()).isEqualTo("object");
        assertThat(detail.at("/properties/name/enum/0").asString()).isEqualTo("Blue Door");
        assertThat(detail.at("/properties/kind/enum/0").asString()).isEqualTo("place");
        assertThat(payload.at("/messages/0/content").asString()).contains("context.requiredDetail is mandatory");
        // Wire evidence only: the loopback reply above does not prove a model follows these instructions.
        assertThat(payload.at("/messages/0/content").asString())
                .contains("Transpose the reviewed everyday event", "not approved history", "physical location", "spatial action", "scene-grounded fact")
                .doesNotContain("using only the supplied setting and reviewed continuity");
        JsonNode data = mapper.readTree(payload.at("/messages/1/content").asString());
        assertThat(data.at("/context/requiredDetail/name").asString()).isEqualTo("Blue Door");
        assertThat(data.at("/context/requiredDetail").size()).isEqualTo(2);
    }
}

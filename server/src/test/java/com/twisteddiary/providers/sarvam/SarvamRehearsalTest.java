package com.twisteddiary.providers.sarvam;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.Translator;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.net.URI;
import java.net.InetSocketAddress;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class SarvamRehearsalTest {
    private static final String CREDENTIAL = "fictional-test-credential";
    private static final Set<SarvamRehearsal.VoicePair> VOICES = Set.of(
            new SarvamRehearsal.VoicePair("bulbul:v4-pro", "fictional_en_story", Language.EN_IN),
            new SarvamRehearsal.VoicePair("bulbul:v4-flash", "fictional_en_plain", Language.EN_IN));
    private final JsonMapper mapper = JsonMapper.builder().build();
    private HttpServer server;
    private URI endpoint;
    private final AtomicInteger calls = new AtomicInteger();
    private volatile String path;
    private volatile String method;
    private volatile String contentType;
    private volatile String credential;
    private volatile byte[] body;
    private volatile int status = 200;
    private volatile String response = "{}";
    private volatile String responseContentType = "application/json";
    private volatile long delay;
    private volatile boolean dropFirst;
    private volatile boolean rejectTitlePatterns;
    @BeforeEach void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            int number = calls.incrementAndGet();
            path = exchange.getRequestURI().getPath();
            method = exchange.getRequestMethod();
            contentType = exchange.getRequestHeaders().getFirst("Content-Type");
            credential = exchange.getRequestHeaders().getFirst("api-subscription-key");
            body = exchange.getRequestBody().readNBytes(2_000_000);
            if (dropFirst && number == 1) { exchange.close(); return; }
            if (delay > 0) try { Thread.sleep(delay); } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            int replyStatus = status;
            String reply = response;
            if (rejectTitlePatterns) {
                // Conservative decoder fixture, not a reconstruction of a discarded provider message.
                var fields = mapper.readTree(body).at("/response_format/json_schema/schema/properties");
                if (fields.path("title").has("pattern") || fields.at("/proposal/properties/bookTitle").has("pattern")) {
                    replyStatus = 400;
                    reply = "{\"error\":{\"code\":\"invalid_request_error\",\"message\":\"Fictional schema rejection.\"}}";
                }
            }
            byte[] bytes = reply.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", responseContentType);
            exchange.getResponseHeaders().set("Location", endpoint + "redirected");
            try {
                exchange.sendResponseHeaders(replyStatus, bytes.length);
                exchange.getResponseBody().write(bytes);
            } catch (java.io.IOException ignored) { /* A bounded client may close a rejected response. */ }
            finally { exchange.close(); }
        });
        endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
        server.start();
    }
    @AfterEach void stop() { server.stop(0); }
    @Test void rejectsPaidHostsBeforeAnyClientCanBeCreated() {
        for (String uri : List.of("https://api.sarvam.ai", "http://localhost:8080", "http://127.0.0.1:8080/path",
                "http://127.0.0.1:8080/?url=evil", "http://user@127.0.0.1:8080/", "http://0.0.0.0:8080")) {
            assertThrows(IllegalArgumentException.class, () -> SarvamRehearsal.create(URI.create(uri), CREDENTIAL, VOICES));
        }
        assertEquals(0, calls.get());
    }
    @Test void onlyExplicitFictionalCredentialsAreAccepted() {
        assertThrows(IllegalArgumentException.class, () -> SarvamRehearsal.create(endpoint, "unapproved-key", VOICES));
        assertThrows(IllegalArgumentException.class, () -> SarvamRehearsal.create(endpoint, "fictional-key\r\nInjected: yes", VOICES));
        assertEquals(0, calls.get());
    }
    @Test void storyUsesV2FixedModelSchemaAndBoundedVisibleContent() {
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content",
                "{\"title\":\"A careful door\",\"scene\":\"The fictional door waited.\",\"proposal\":null}")))));
        var request = new Request("Fictional marker: a door waited.", Style.COMEDY, Language.EN_IN, null);
        assertEquals("The fictional door waited.", adapters().story().generate(request).scene());
        assertWire("/v2/chat/completions", "application/json");
        JsonNode sent = mapper.readTree(body);
        assertEquals("sarvam-105b", sent.path("model").asString());
        assertFalse(sent.path("stream").asBoolean());
        assertEquals(768, sent.path("max_tokens").asInt());
        assertFalse(sent.has("max_completion_tokens"));
        assertEquals("json_schema", sent.path("response_format").path("type").asString());
        assertTrue(sent.path("response_format").path("json_schema").path("strict").asBoolean());
        assertEquals(body.length + 1024L, SarvamRehearsal.storyBound(request));
        assertFalse(sent.path("messages").get(1).path("content").asString().contains("context"));
    }
    @Test void hindiTitleGuidanceAndLengthBoundsReachBothFieldsWithoutDecoderRegex() {
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content",
                "{\"title\":\"अनभेजा प्रस्ताव\",\"scene\":\"यात्री ने प्रस्ताव नहीं भेजा।\",\"proposal\":{\"bookTitle\":\"दीपकों का नगर\",\"alias\":\"यात्री\",\"detail\":null,\"recap\":\"प्रस्ताव अनभेजा रहा।\",\"thread\":null}}")))));
        var request = new Request("मैंने प्रस्ताव नहीं भेजा।", Style.FANTASY, Language.HI_IN,
                new Context("A fictional city.", null, List.of(), null, null, null));
        assertEquals("अनभेजा प्रस्ताव", adapters().story().generate(request).title());
        var properties = mapper.readTree(body).at("/response_format/json_schema/schema/properties");
        for (var field : List.of(properties.get("title"), properties.at("/proposal/properties/bookTitle"))) {
            assertFalse(field.has("pattern"));
            assertEquals(1, field.path("minLength").asInt());
            assertEquals(80, field.path("maxLength").asInt());
            assertTrue(field.path("description").asString().contains("देवनागरी"));
        }
        assertEquals(1, calls.get());
    }
    @Test void aHindiStoryUsesTheConservativeDecoderContractWithoutChangingReviewedNames() {
        rejectTitlePatterns = true;
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content",
                "{\"title\":\"Blue Door पर ठहराव\",\"scene\":\"Kaelen ने Blue Door के सामने प्रस्ताव नहीं भेजा।\",\"proposal\":{\"bookTitle\":\"दीपकों का नगर\",\"alias\":null,\"detail\":null,\"recap\":\"Kaelen का प्रस्ताव अनभेजा रहा।\",\"thread\":null}}")))));
        var request = new Request("मैंने प्रस्ताव नहीं भेजा।", Style.FANTASY, Language.HI_IN,
                new Context("A fictional city.", "Kaelen", List.of(new Fact(FactKind.PLACE, "Blue Door", "Kaelen stood at Blue Door.")), null, null, null));
        var result = assertDoesNotThrow(() -> adapters().story().generate(request));
        assertEquals("Blue Door पर ठहराव", result.title());
        assertEquals("दीपकों का नगर", result.proposal().bookTitle());
        assertEquals("Kaelen ने Blue Door के सामने प्रस्ताव नहीं भेजा।", result.scene());
        JsonNode data = mapper.readTree(mapper.readTree(body).at("/messages/1/content").asString());
        assertEquals("Kaelen", data.at("/context/alias").asString());
        assertEquals("Blue Door", data.at("/context/facts/0/name").asString());
        assertEquals(1, calls.get());
    }
    @Test void hindiHasNativeInstructionTextWithoutChangingTheEnglishInstructionLanguage() {
        for (Language language : List.of(Language.HI_IN, Language.EN_IN)) {
            var request = new Request("A fictional choice.", Style.FANTASY, language,
                new Context("A fictional city.", null, List.of(), null, null, null));
            var data = mapper.readTree(SarvamPrompt.body(request));
            String instructions = data.at("/messages/0/content").asString();
            boolean nativeHindi = java.util.regex.Pattern.compile("[\\p{IsDevanagari}&&\\p{L}]")
                .matcher(instructions).find();
            assertEquals(language == Language.HI_IN, nativeHindi);
            assertEquals(2, data.get("messages").size());
            assertEquals(768, data.get("max_tokens").intValue());
            assertEquals(SarvamPrompt.body(request).length + 1024L, SarvamRehearsal.storyBound(request));
        }
        assertEquals(0, calls.get());
    }
    @Test void explicitComparisonMatchesMuseSamplingWithoutChangingProductionDefaultsOrUnderreserving() {
        var request = new Request("A fictional choice.", Style.FANTASY, Language.EN_IN,
            new Context("A fictional city.", null, List.of(), null, null, null));
        var standard = mapper.readTree(SarvamPrompt.body(request));
        byte[] compared = SarvamPrompt.body(request, true); var comparison = mapper.readTree(compared);
        assertEquals(0.45, standard.get("temperature").doubleValue()); assertEquals("low", standard.get("reasoning_effort").asString());
        assertEquals(0.2, comparison.get("temperature").doubleValue()); assertTrue(comparison.get("reasoning_effort").isNull());
        assertEquals(768, comparison.get("max_tokens").intValue());
        assertEquals(standard.get("messages"), comparison.get("messages"));
        assertTrue(SarvamRehearsal.storyBound(request) >= compared.length + 1024L);
        assertEquals(0, calls.get());
    }
    @Test void completeReservationIncludesReviewedOpeningAndResolvedHistoryWithoutCreatingARequest() {
        var request = new Request("A fictional choice.", Style.FANTASY, Language.EN_IN,
            new Context("A fictional city.", "Traveller", List.of(), "A gate was chosen.", "What waits?", null, null,
                List.of(new RecentChapter("The Gate", "A gate creaked beside the road.")), List.of("Which gate?"), "The gate stayed open."));
        byte[] body = SarvamPrompt.body(request);
        var data = mapper.readTree(mapper.readTree(body).at("/messages/1/content").asString());
        assertEquals("A gate creaked beside the road.", data.at("/context/recentChapters/0/opening").asString());
        assertEquals("Which gate?", data.at("/context/resolvedThreads/0").asString());
        assertEquals("The gate stayed open.", data.at("/context/lastSceneEnding").asString());
        assertEquals(body.length + 1024L, SarvamRehearsal.storyBound(request));
        assertEquals(0, calls.get());
    }
    @Test void truncatedOrWrongModelStoryNeverReturnsProse() {
        for (String model : List.of("sarvam-105b", "unrequested-model")) {
            response = mapper.writeValueAsString(Map.of("model", model, "choices", List.of(Map.of(
                    "finish_reason", model.equals("sarvam-105b") ? "length" : "stop",
                    "message", Map.of("role", "assistant", "content", "{}")))));
            ProviderFailure failure = assertThrows(ProviderFailure.class, () -> adapters().story().generate(comedy()));
            assertEquals("INVALID_PROVIDER_RESPONSE", failure.code());
            assertTrue(failure.uncertainDebit());
        }
    }
    @Test void aFantasySettingWithoutOptionalContinuityIsValidAndSendsOnlyApprovedFields() {
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content",
                "{\"title\":\"A fictional door\",\"scene\":\"The fictional keeper waited.\",\"proposal\":{\"bookTitle\":\"Fictional doors\",\"alias\":\"Keeper\",\"detail\":null,\"recap\":\"The fictional keeper waited.\",\"thread\":null}}")))));
        var request = new Request("A fictional door.", Style.FANTASY, Language.EN_IN, new Context("A fictional city.", null, null, null, null, null));
        assertEquals("The fictional keeper waited.", adapters().story().generate(request).scene());
        JsonNode data = mapper.readTree(mapper.readTree(body).path("messages").get(1).path("content").asString());
        assertEquals(1, data.path("context").size());
        assertEquals("A fictional city.", data.path("context").path("setting").asString());
        assertEquals(body.length + 1024L, SarvamRehearsal.storyBound(request));
    }
    @Test void namedDetailIsSeparateFromRecapAndTheFictionalResponseStaysExact() {
        String scene = "The traveller chose the Blue Door. ".repeat(18);
        String detailFact = "The traveller chose it from three ideas.";
        String content = mapper.writeValueAsString(Map.of("title", "A fictional choice", "scene", scene,
                "proposal", Map.of("bookTitle", "Fictional doors", "alias", "The Traveller",
                        "detail", Map.of("kind", "place", "name", "Blue Door", "fact", detailFact),
                        "recap", "The traveller chose the Blue Door.", "thread", "Where will it lead?")));
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content", content)))));
        var request = new Request("I had three ideas. I chose one and called it the Blue Door.", Style.FANTASY,
                Language.EN_IN, new Context("A lantern city where hidden doors appear at dusk.", null, List.of(), null, null, null));
        var result = adapters().story().generate(request);
        assertEquals(scene, result.scene());
        assertEquals(FactKind.PLACE, result.proposal().detail().kind());
        assertEquals("Blue Door", result.proposal().detail().name());
        assertEquals(detailFact, result.proposal().detail().fact());
        JsonNode sent = mapper.readTree(body);
        String instructions = sent.path("messages").get(0).path("content").asString();
        assertTrue(instructions.contains("Mentioning the name only in scene or recap does not fill proposal.detail."));
        assertTrue(instructions.contains("Do not use detail:null in that case."));
        assertTrue(instructions.contains("Before returning JSON, check"));
        assertTrue(instructions.contains("Use detail:null when there is no useful new or updated detail"));
        JsonNode data = mapper.readTree(sent.path("messages").get(1).path("content").asString());
        assertEquals(request.excerpt(), data.path("excerpt").asString());
        assertEquals(1, data.path("context").size());
        assertEquals(body.length + 1024L, SarvamRehearsal.storyBound(request));
        assertEquals(1, calls.get());
    }
    @Test void explicitRequiredDetailUsesExactSchemaAndValidationWithoutRetryOrProseRepair() {
        var request = new Request("I chose the Blue Door.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, List.of(), null, null, null, new RequiredDetail(FactKind.PLACE, "Blue Door")));
        String valid = "{\"title\":\"A fictional choice\",\"scene\":\"The traveller chose the Blue Door.\",\"proposal\":{\"bookTitle\":null,\"alias\":null,\"detail\":{\"kind\":\"place\",\"name\":\"Blue Door\",\"fact\":\"It was chosen.\"},\"recap\":\"The Blue Door was chosen.\",\"thread\":null}}";
        for (String content : List.of(valid.replace("{\"kind\":\"place\",\"name\":\"Blue Door\",\"fact\":\"It was chosen.\"}", "null"),
                valid.replace("\"kind\":\"place\"", "\"kind\":\"object\""),
                valid.replace("\"name\":\"Blue Door\"", "\"name\":\"Another Door\""),
                valid.replace("The traveller chose the Blue Door.", "The traveller waited."),
                valid.replace("It was chosen.", "...—?!"))) {
            response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                    "finish_reason", "stop", "message", Map.of("role", "assistant", "content", content)))));
            int before = calls.get();
            StoryFailure failure = assertThrows(StoryFailure.class, () -> adapters().story().generate(request));
            assertEquals(502, failure.status()); assertEquals("STORY_REQUIREMENT_UNMET", failure.code());
            assertFalse(failure.retryable()); assertNull(failure.getCause());
            assertFalse(failure.toString().contains("Blue Door"));
            assertEquals(1, calls.get() - before);
        }
        response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                "finish_reason", "stop", "message", Map.of("role", "assistant", "content", valid)))));
        assertEquals("It was chosen.", adapters().story().generate(request).proposal().detail().fact());
        JsonNode sent = mapper.readTree(body);
        JsonNode detail = sent.at("/response_format/json_schema/schema/properties/proposal/properties/detail");
        assertEquals("object", detail.path("type").asString());
        assertEquals("place", detail.at("/properties/kind/enum/0").asString());
        assertEquals("Blue Door", detail.at("/properties/name/enum/0").asString());
        assertTrue(sent.at("/messages/0/content").asString().contains("context.requiredDetail is mandatory"));
        // Wire evidence only: the loopback reply above does not prove a model follows these instructions.
        String instructions = sent.at("/messages/0/content").asString();
        for (String guidance : List.of("Only the reviewed data establishes story facts", "not approved history", "physical location", "spatial action", "scene-grounded fact")) {
            assertTrue(instructions.contains(guidance), guidance);
        }
        assertFalse(instructions.contains("Use only the reviewed setting and continuity"));
        JsonNode data = mapper.readTree(sent.at("/messages/1/content").asString());
        assertEquals(2, data.at("/context/requiredDetail").size());
        assertEquals("Blue Door", data.at("/context/requiredDetail/name").asString());
        assertEquals(body.length + 1024L, SarvamRehearsal.storyBound(request));
    }
    @Test void rejectedStoryQualityKeepsItsSafeCategoryWithoutARepairCall() throws Exception {
        var cases = mapper.readTree(Files.readString(Path.of("../fixtures/story-quality-v1.json"))).get("cases");
        for (JsonNode test : cases) {
            if (test.get("error").isNull()) continue;
            var request = new com.twisteddiary.story.StoryPayloadValidator().request(test.get("request").toString().getBytes(StandardCharsets.UTF_8));
            response = mapper.writeValueAsString(Map.of("model", "sarvam-105b", "choices", List.of(Map.of(
                    "finish_reason", "stop", "message", Map.of("role", "assistant", "content", test.get("response").toString())))));
            int before = calls.get();
            var failure = assertThrows(StoryFailure.class, () -> adapters().story().generate(request));
            assertEquals(test.get("error").stringValue(), failure.code(), test.get("id").stringValue());
            assertEquals(502, failure.status()); assertFalse(failure.retryable()); assertNull(failure.getCause());
            assertEquals(1, calls.get() - before);
        }
    }
    @Test void transcriptionForwardsCanonicalWavAsMultipartAndPreservesLiteralTranscript() {
        response = "{\"request_id\":\"fictional-request\",\"transcript\":\"Fictional <happy> was written.\",\"language_code\":null}";
        var result = adapters().transcription().transcribe(new Transcriber.Request(wav(), Transcriber.Mode.CODEMIX));
        assertEquals("Fictional <happy> was written.", result.transcript());
        assertNull(result.detectedLanguage());
        assertWire("/speech-to-text", "multipart/form-data;");
        String sent = new String(body, StandardCharsets.ISO_8859_1);
        for (String value : List.of("name=\"file\"", "filename=\"recording.wav\"", "Content-Type: audio/wav",
                "name=\"model\"", "saaras:v4", "name=\"mode\"", "codemix", "name=\"language_code\"", "unknown")) assertTrue(sent.contains(value), value);
        assertTrue(sent.contains("RIFF"));
    }
    @Test void invalidWavNeverReachesProvider() {
        assertThrows(StoryFailure.class, () -> adapters().transcription().transcribe(new Transcriber.Request(new byte[60], Transcriber.Mode.TRANSCRIBE)));
        assertEquals(0, calls.get());
    }
    @Test void translationSetsMayuraAndExactLanguagePair() {
        response = "{\"request_id\":\"fictional-request\",\"translated_text\":\"काल्पनिक दरवाज़ा बंद था।\",\"source_language_code\":\"en-IN\"}";
        var result = adapters().translation().translate(new Translator.Request("The fictional door was closed.", Language.EN_IN, Language.HI_IN));
        assertEquals("काल्पनिक दरवाज़ा बंद था।", result.text());
        assertWire("/translate", "application/json");
        JsonNode sent = mapper.readTree(body);
        assertEquals("mayura:v1", sent.path("model").asString());
        assertEquals("en-IN", sent.path("source_language_code").asString());
        assertEquals("hi-IN", sent.path("target_language_code").asString());
        assertEquals("The fictional door was closed.", sent.path("input").asString());
    }
    @Test void a698UnitFictionalSceneUsesNativeHindiOptionsWithoutChangingTheSource() {
        String source=("Fictional fixture. "+"The lantern waited by the window. ".repeat(30)).substring(0,698);
        response="{\"translated_text\":\"काल्पनिक यात्री ने प्रस्ताव नहीं भेजा।\",\"source_language_code\":\"en-IN\"}";
        var result=adapters().translation().translate(new Translator.Request(source,Language.EN_IN,Language.HI_IN));
        assertEquals("काल्पनिक यात्री ने प्रस्ताव नहीं भेजा।",result.text());
        assertWire("/translate","application/json");var sent=mapper.readTree(body);
        assertEquals(Set.of("model", "input", "mode", "numerals_format", "output_script", "source_language_code", "target_language_code"),
            Set.copyOf(sent.propertyNames()));
        assertEquals(698,sent.path("input").asString().length());assertEquals(source,sent.path("input").asString());
        assertEquals("mayura:v1",sent.path("model").asString());assertEquals("en-IN",sent.path("source_language_code").asString());assertEquals("hi-IN",sent.path("target_language_code").asString());
        assertEquals(1,calls.get());
    }
    @Test void documented403AuthenticationAnd503RateLimitRemainDistinctWithoutRetainingBodies() {
        int[] statuses={403,503,429};
        String[] providerCodes={"invalid_api_key_error","rate_limit_exceeded_error","seat_budget_exhausted_error"};
        String[] appCodes={"PROVIDER_AUTHENTICATION_FAILED","PROVIDER_RATE_LIMITED","PROVIDER_QUOTA_EXHAUSTED"};
        var categories=List.of(ProviderFailure.ProviderCode.INVALID_API_KEY,ProviderFailure.ProviderCode.RATE_LIMIT_EXCEEDED,ProviderFailure.ProviderCode.SEAT_BUDGET_EXHAUSTED);
        for (int index=0;index<statuses.length;index++) {
            status=statuses[index];
            response=mapper.writeValueAsString(Map.of("error",Map.of("code",providerCodes[index],"message","PRIVATE_MARKER "+CREDENTIAL,"request_id","PRIVATE_MARKER")));
            var failure=assertThrows(ProviderFailure.class,()->adapters().translation().translate(new Translator.Request("Fictional fixture.",Language.EN_IN,Language.HI_IN)));
            assertEquals(appCodes[index],failure.code());assertEquals(categories.get(index),failure.providerCode());assertEquals(status,failure.upstreamStatus());
            assertNull(failure.getCause());assertFalse(failure.toString().contains("PRIVATE_MARKER"));assertFalse(failure.toString().contains(CREDENTIAL));
        }
        assertEquals(3,calls.get());
    }
    @Test void unknownDuplicateOversizedAndNonJsonErrorBodiesNeverEscapeAsDiagnosticText() {
        status=403;
        for (String unsafe:List.of("{\"error\":{\"code\":\"PRIVATE_MARKER\"}}",
                "{\"error\":{\"code\":\"invalid_api_key_error\",\"code\":\"PRIVATE_MARKER\"}}",
                "{\"error\":{\"code\":\"invalid_api_key_error\"}} {}",
                "{\"error\":{\"code\":\"invalid_api_key_error\",\"message\":\""+"x".repeat(5000)+"\"}}",
                "PRIVATE_MARKER "+CREDENTIAL)) {
            response=unsafe;
            var failure=assertThrows(ProviderFailure.class,()->adapters().translation().translate(new Translator.Request("Fictional fixture.",Language.EN_IN,Language.HI_IN)));
            assertEquals("PROVIDER_ACCESS_DENIED",failure.code());assertEquals(ProviderFailure.ProviderCode.UNKNOWN,failure.providerCode());
            assertEquals(403,failure.upstreamStatus());assertNull(failure.getCause());assertFalse(failure.toString().contains("PRIVATE_MARKER"));
        }
        responseContentType="text/plain";response="{\"error\":{\"code\":\"invalid_api_key_error\"}}";
        var failure=assertThrows(ProviderFailure.class,()->adapters().translation().translate(new Translator.Request("Fictional fixture.",Language.EN_IN,Language.HI_IN)));
        assertEquals(ProviderFailure.ProviderCode.UNKNOWN,failure.providerCode());assertEquals(6,calls.get());
    }
    @Test void proBuildsDirectionsAndDecodesWavWhileSanitizingWarnings() {
        response = audioResponse("[\"unsupported tag changed: PRIVATE_MARKER\"]");
        Narrator.Clip clip = adapters().proNarrator().narrate(narration("The fictional door waited.", Narrator.Delivery.DIRECTED, Emotion.WHISPER, Sound.SIGH));
        assertArrayEquals(wav(), clip.bytes());
        assertEquals("audio/wav", clip.contentType());
        assertEquals("sarvam", clip.provider());
        assertEquals("bulbul:v4-pro", clip.model());
        assertEquals("adjusted-direction", clip.warning());
        assertWire("/text-to-speech", "application/json");
        JsonNode sent = mapper.readTree(body);
        assertEquals("<whisper>The fictional door waited. [SIGH]", sent.path("text").asString());
        assertEquals("fictional_en_story", sent.path("speaker").asString());
        assertEquals("en-IN", sent.path("language_code").asString());
        assertEquals("wav", sent.path("output_audio_codec").asString());
        assertEquals("bulbul:v4-pro", sent.path("model").asString());
    }
    @Test void finalTaggedLengthIsCheckedBeforeDispatch() {
        response = audioResponse(null);
        adapters().proNarrator().narrate(narration("a".repeat(490), Narrator.Delivery.DIRECTED, Emotion.WHISPER, null));
        adapters().proNarrator().narrate(narration("a".repeat(491), Narrator.Delivery.DIRECTED, Emotion.WHISPER, null));
        assertThrows(StoryFailure.class, () -> adapters().proNarrator().narrate(narration("a".repeat(492), Narrator.Delivery.DIRECTED, Emotion.WHISPER, null)));
        assertEquals(2, calls.get());
    }
    @Test void rawTagsWrongVoiceWrongRulesOrWrongPartNeverDispatch() {
        for (var request : List.of(
                narration("<happy>Fictional", Narrator.Delivery.PLAIN, null, null),
                new Narrator.Request(UUID.randomUUID(), 0, 1, Language.HI_IN, "fictional_en_story", Narrator.Delivery.PLAIN, "काल्पनिक", null, null, 1),
                new Narrator.Request(UUID.randomUUID(), 1, 1, Language.EN_IN, "fictional_en_story", Narrator.Delivery.PLAIN, "Fictional", null, null, 1),
                new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional_en_story", Narrator.Delivery.PLAIN, "Fictional", null, null, 2))) {
            assertThrows(StoryFailure.class, () -> adapters().proNarrator().narrate(request));
        }
        assertEquals(0, calls.get());
    }
    @Test void missingAccessQuotaOrBusyAreSafeAndNeverRetriedOrChangedToFlash() {
        for (int upstream : List.of(401, 402, 403, 422, 429, 503)) {
            status = upstream;
            response = "PRIVATE_MARKER fictional-test-credential";
            ProviderFailure failure = assertThrows(ProviderFailure.class, () -> adapters().proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null)));
            assertFalse(failure.toString().contains("PRIVATE_MARKER"));
            assertFalse(failure.toString().contains(CREDENTIAL));
            assertEquals(switch (upstream) {
                case 401 -> "PROVIDER_AUTHENTICATION_FAILED";
                case 402 -> "PROVIDER_QUOTA_EXHAUSTED";
                case 403 -> "PROVIDER_ACCESS_DENIED";
                case 422 -> "PROVIDER_REQUEST_REJECTED";
                case 429 -> "PROVIDER_RATE_LIMITED";
                default -> "PROVIDER_UNAVAILABLE";
            }, failure.code());
            assertEquals(upstream, failure.upstreamStatus());
            assertNull(failure.getCause());
        }
        assertEquals(6, calls.get());
    }
    @Test void timeoutRetainsUncertainDebitWithoutRetry() {
        delay = 900;
        ProviderFailure failure = assertThrows(ProviderFailure.class, () -> SarvamRehearsal.create(endpoint, CREDENTIAL, VOICES, Duration.ofMillis(300))
                .proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null)));
        assertEquals(504, failure.status());
        assertEquals("PROVIDER_TIMEOUT", failure.code());
        assertTrue(failure.uncertainDebit());
        assertEquals(1, calls.get());
    }
    @Test void aDroppedConnectionIsNeverRetriedEvenWithJdkPostRetriesEnabled() {
        String previous = System.getProperty("jdk.httpclient.enableAllMethodRetry");
        System.setProperty("jdk.httpclient.enableAllMethodRetry", "true");
        try {
            dropFirst = true;
            response = "{\"translated_text\":\"काल्पनिक।\"}";
            var failure = assertThrows(ProviderFailure.class, () -> adapters().translation().translate(new Translator.Request("Fictional.", Language.EN_IN, Language.HI_IN)));
            assertTrue(failure.uncertainDebit());
            assertEquals(1, calls.get());
        } finally {
            if (previous == null) System.clearProperty("jdk.httpclient.enableAllMethodRetry");
            else System.setProperty("jdk.httpclient.enableAllMethodRetry", previous);
        }
    }
    @Test void redirectsMalformedBase64AndUndecodableAudioFailClosed() {
        status = 302;
        assertThrows(ProviderFailure.class, () -> adapters().proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null)));
        assertEquals(1, calls.get());
        status = 200;
        for (String value : List.of("not-base64", Base64.getEncoder().encodeToString("RIFF fake WAVE".getBytes(StandardCharsets.UTF_8)))) {
            response = "{\"audios\":[\"" + value + "\"]}";
            assertThrows(ProviderFailure.class, () -> adapters().proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null)));
        }
        assertEquals(3, calls.get());
    }
    @Test void flashUsesExplicitPlainMp3AndRejectsMismatchedWav() {
        response = audioResponse(null);
        var request = new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional_en_plain", Narrator.Delivery.PLAIN, "Fictional.", null, null, 1);
        assertThrows(ProviderFailure.class, () -> adapters().flashNarrator().narrate(request));
        assertEquals(1, calls.get());
        JsonNode sent = mapper.readTree(body);
        assertEquals("bulbul:v4-flash", sent.path("model").asString());
        assertEquals("mp3", sent.path("output_audio_codec").asString());
        assertEquals("fictional_en_plain", sent.path("speaker").asString());
        var directed = new Narrator.Request(request.playbackId(), 0, 1, Language.EN_IN, request.voiceId(), Narrator.Delivery.DIRECTED, "Fictional.", Emotion.WHISPER, null, 1);
        assertThrows(StoryFailure.class, () -> adapters().flashNarrator().narrate(directed));
        assertEquals(1, calls.get());
    }
    @Test void flashDecodesARealSilentMp3FromTheExplicitPlainAdapter() throws Exception {
        byte[] mp3;
        try (var stream = getClass().getResourceAsStream("silence.mp3")) {
            assertNotNull(stream);
            mp3 = stream.readAllBytes();
        }
        response = "{\"request_id\":\"fictional-flash\",\"audios\":[\"" + Base64.getEncoder().encodeToString(mp3) + "\"]}";
        var request = new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional_en_plain", Narrator.Delivery.PLAIN, "Fictional.", null, null, 1);
        var clip = adapters().flashNarrator().narrate(request);
        assertArrayEquals(mp3, clip.bytes());
        assertEquals("audio/mpeg", clip.contentType());
        assertEquals("bulbul:v4-flash", clip.model());
        assertEquals(1, calls.get());
    }
    @Test void nonJsonSuccessCannotBeAcceptedAsAnApiEnvelope() {
        response = "{\"translated_text\":\"काल्पनिक।\"}";
        responseContentType = "text/html";
        assertThrows(ProviderFailure.class, () -> adapters().translation().translate(new Translator.Request("Fictional.", Language.EN_IN, Language.HI_IN)));
        assertEquals(1, calls.get());
    }
    @Test void duplicateFieldsOversizeEnvelopesAndMultipleClipsAreRejected() {
        for (String value : List.of("{\"translated_text\":\"one\",\"translated_text\":\"two\"}",
                "{\"translated_text\":\"" + "x".repeat(65536) + "\"}")) {
            response = value;
            assertThrows(ProviderFailure.class, () -> adapters().translation().translate(new Translator.Request("Fictional.", Language.EN_IN, Language.HI_IN)));
        }
        response = "{\"audios\":[\"" + Base64.getEncoder().encodeToString(wav()) + "\",\"" + Base64.getEncoder().encodeToString(wav()) + "\"]}";
        assertThrows(ProviderFailure.class, () -> adapters().proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null)));
        assertEquals(3, calls.get());
    }
    @Test void opaqueQualityWarningsKeepValidAudioAndOnlyExposeTheSafeCategory() {
        for (String warning : List.of("[\"quality check incomplete PRIVATE_MARKER\"]", "[{\"unknown\":\"PRIVATE_MARKER\"}]")) {
            response = audioResponse(warning);
            var clip = adapters().proNarrator().narrate(narration("Fictional.", Narrator.Delivery.PLAIN, null, null));
            assertArrayEquals(wav(), clip.bytes());
            assertEquals("incomplete-quality-checks", clip.warning());
        }
    }
    @Test void utf16AndHindiPartsRetainTheirExactTextAtTheFinalLimit() {
        response = audioResponse(null);
        String text = "😀".repeat(250);
        adapters().proNarrator().narrate(narration(text, Narrator.Delivery.PLAIN, null, null));
        assertEquals(text, mapper.readTree(body).path("text").asString());
        assertThrows(StoryFailure.class, () -> adapters().proNarrator().narrate(narration(text + "a", Narrator.Delivery.PLAIN, null, null)));
        var hindiVoices = Set.of(new SarvamRehearsal.VoicePair("bulbul:v4-pro", "fictional_hi_story", Language.HI_IN));
        var request = new Narrator.Request(UUID.randomUUID(), 0, 1, Language.HI_IN, "fictional_hi_story", Narrator.Delivery.PLAIN, "काल्पनिक दरवाज़ा।", null, null, 1);
        SarvamRehearsal.create(endpoint, CREDENTIAL, hindiVoices).proNarrator().narrate(request);
        assertEquals("काल्पनिक दरवाज़ा।", mapper.readTree(body).path("text").asString());
        assertEquals("hi-IN", mapper.readTree(body).path("language_code").asString());
        assertEquals(2, calls.get());
    }
    private SarvamRehearsal.Adapters adapters() { return SarvamRehearsal.create(endpoint, CREDENTIAL, VOICES); }
    private Request comedy() { return new Request("A fictional door.", Style.COMEDY, Language.EN_IN, null); }
    private Narrator.Request narration(String text, Narrator.Delivery delivery, Emotion emotion, Sound sound) {
        return new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional_en_story", delivery, text, emotion, sound, 1);
    }
    private String audioResponse(String warnings) {
        return "{\"request_id\":\"fictional-request\",\"audios\":[\"" + Base64.getEncoder().encodeToString(wav()) + "\"]" + (warnings == null ? "" : ",\"warnings\":" + warnings) + "}";
    }
    private void assertWire(String expectedPath, String typePrefix) {
        assertEquals(expectedPath, path);
        assertEquals("POST", method);
        assertTrue(contentType.startsWith(typePrefix));
        assertEquals(CREDENTIAL, credential);
    }
    private byte[] wav() {
        byte[] bytes = new byte[364];
        var buffer = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN);
        buffer.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(bytes.length - 8).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII))
                .putInt(16).putShort((short) 1).putShort((short) 1).putInt(16000).putInt(32000).putShort((short) 2).putShort((short) 16)
                .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(320);
        return bytes;
    }
}

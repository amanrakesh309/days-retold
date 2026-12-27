package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.Translator;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class PaidDispatchTest {
    @TempDir Path temporary;
    private static final Set<SarvamRehearsal.VoicePair> VOICES = Set.of(
        new SarvamRehearsal.VoicePair("bulbul:v4-pro", "fictional_en_story", Language.EN_IN));
    private HttpServer server;
    private URI endpoint;
    private SpendingLedger ledger;
    private final AtomicInteger calls = new AtomicInteger();
    private volatile int responseStatus = 200;
    private volatile String response = "{\"translated_text\":\"काल्पनिक दरवाज़ा।\"}";
    private volatile long delay;
    private final CountDownLatch received = new CountDownLatch(1);
    @BeforeEach void start() throws Exception {
        Path base = Files.createDirectories(temporary.resolve("volume")).resolve("spending");
        Path anchor = Files.createDirectories(temporary.resolve("independent")).resolve("anchor");
        ledger = SpendingLedger.open(base, anchor, BudgetProvisioner.provision(base, anchor));
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            exchange.getRequestBody().readNBytes(2_000_000);
            calls.incrementAndGet(); received.countDown();
            if (delay > 0) try { Thread.sleep(delay); } catch (InterruptedException interrupted) { Thread.currentThread().interrupt(); }
            byte[] bytes = response.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            try { exchange.sendResponseHeaders(responseStatus, bytes.length); exchange.getResponseBody().write(bytes); }
            catch (java.io.IOException ignored) { /* Cancellation closes the loopback response. */ }
            finally { exchange.close(); }
        });
        endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/");
        server.start();
    }
    @AfterEach void stop() { if (server != null) server.stop(0); if (ledger != null) ledger.close(); }

    @Test void disabledProductionPathNeverCreatesOrDispatchesAnAdapter() {
        var disabled = PaidProcessing.disabled();
        assertFalse(disabled.configured()); assertFalse(disabled.available()); assertTrue(disabled.voices().isEmpty());
        assertEquals("LIVE_PROCESSING_DISABLED", assertThrows(StoryFailure.class,
            () -> disabled.story(UUID.randomUUID(), comedy())).code());
        assertEquals(0, calls.get());
    }
    @Test void realHostsCannotBePassedToTheExplicitRehearsalFactory() {
        assertThrows(IllegalArgumentException.class, () -> PaidProcessing.rehearse(URI.create("https://api.sarvam.ai"),
            "fictional-test-credential", VOICES, ledger, prices(), Allowance.INTEGRATION, "bulbul:v4-pro", Duration.ofSeconds(1)));
        assertEquals(0, calls.get()); assertEquals(0, ledger.status().operationCount());
    }
    @Test void unknownRateStopsBeforeReservationOrProviderDispatch() {
        var processing = processing(PriceBounds.unconfigured(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertEquals("PRICE_UNAVAILABLE", assertThrows(StoryFailure.class,
            () -> processing.translate(UUID.randomUUID(), translation())).code());
        assertEquals(0, calls.get()); assertEquals(0, ledger.status().operationCount());
    }
    @Test void invalidInputsCannotReserveOrReachTheProvider() {
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertThrows(StoryFailure.class, () -> processing.transcribe(UUID.randomUUID(),
            new Transcriber.Request(new byte[60], Transcriber.Mode.CODEMIX)));
        assertThrows(StoryFailure.class, () -> processing.translate(UUID.randomUUID(),
            new Translator.Request("a".repeat(1001), Language.EN_IN, Language.HI_IN)));
        assertThrows(StoryFailure.class, () -> processing.narrate(UUID.randomUUID(),
            new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "forged", Narrator.Delivery.PLAIN, "Fictional.", null, null, 1)));
        assertThrows(StoryFailure.class, () -> processing.narrate(UUID.randomUUID(),
            new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional_en_story", Narrator.Delivery.DIRECTED, "a".repeat(492), Emotion.WHISPER, null, 1)));
        assertEquals(0, calls.get()); assertEquals(0, ledger.status().operationCount());
    }
    @Test void successfulTranslationRetainsItsBoundAndDuplicateMakesOneCall() {
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        UUID operation = UUID.randomUUID();
        assertEquals("काल्पनिक दरवाज़ा।", processing.translate(operation, translation()).text());
        assertEquals(15, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertFalse(ledger.status().stopped());
        assertEquals("DUPLICATE_OPERATION", assertThrows(StoryFailure.class,
            () -> processing.translate(operation, translation())).code());
        assertEquals(1, calls.get());
    }
    @Test void storyReservesEntireSerializedPromptAndFullBilledOutputCap() {
        response = "{\"model\":\"sarvam-105b\",\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"role\":\"assistant\",\"content\":\"{\\\"title\\\":\\\"Fictional\\\",\\\"scene\\\":\\\"The fictional door waited.\\\",\\\"proposal\\\":null}\"}}]}";
        var request = comedy();
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertEquals("The fictional door waited.", processing.story(UUID.randomUUID(), request).scene());
        assertEquals(SarvamRehearsal.storyBound(request) + 768,
            ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertEquals(1, calls.get());
    }
    @Test void fantasyWithOnlyASettingDoesNotInventNullableContextFields() {
        response = "{\"model\":\"sarvam-105b\",\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"role\":\"assistant\",\"content\":\"{\\\"title\\\":\\\"Fictional\\\",\\\"scene\\\":\\\"The fictional door waited.\\\",\\\"proposal\\\":{\\\"bookTitle\\\":null,\\\"alias\\\":null,\\\"detail\\\":null,\\\"recap\\\":\\\"A door waited.\\\",\\\"thread\\\":null}}\"}}]}";
        var request = new Request("The fictional door waited.", Style.FANTASY, Language.EN_IN,
            new Context("A fictional city.", null, null, null, null, null));
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertEquals("The fictional door waited.", processing.story(UUID.randomUUID(), request).scene());
        assertEquals(1, calls.get());
        assertFalse(ledger.status().stopped());
    }
    @Test void unmetStoryRequirementRetainsReservationAndStopsWithoutRetry() {
        response = "{\"model\":\"sarvam-105b\",\"choices\":[{\"finish_reason\":\"stop\",\"message\":{\"role\":\"assistant\",\"content\":\"{\\\"title\\\":\\\"Fictional\\\",\\\"scene\\\":\\\"The fictional Blue Door waited.\\\",\\\"proposal\\\":{\\\"bookTitle\\\":null,\\\"alias\\\":null,\\\"detail\\\":null,\\\"recap\\\":\\\"The Blue Door waited.\\\",\\\"thread\\\":null}}\"}}]}";
        var request = new Request("The fictional Blue Door waited.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, null, null, null, null, new RequiredDetail(FactKind.PLACE, "Blue Door")));
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        StoryFailure failure = assertThrows(StoryFailure.class, () -> processing.story(UUID.randomUUID(), request));
        assertEquals("STORY_REQUIREMENT_UNMET", failure.code()); assertEquals(502, failure.status()); assertFalse(failure.retryable());
        assertEquals(SarvamRehearsal.storyBound(request) + 768, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertEquals("UNCERTAIN_DEBIT", ledger.status().reason());
        assertTrue(ledger.status().stopped());
        assertThrows(StoryFailure.class, () -> processing.story(UUID.randomUUID(), request));
        assertEquals(1, calls.get()); assertEquals(1, ledger.status().operationCount());
    }
    @Test void transcriptionRoundsVerifiedDurationUpToWholeBilledSeconds() {
        response = "{\"transcript\":\"Fictional words.\",\"language_code\":\"en-IN\"}";
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertEquals("Fictional words.", processing.transcribe(UUID.randomUUID(), new Transcriber.Request(wav(), Transcriber.Mode.CODEMIX)).transcript());
        assertEquals(1000, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertEquals(1, calls.get());
    }
    @Test void translationReservesTheConservativeUtf16Length() {
        var processing=processing(prices(),Duration.ofSeconds(1),Allowance.INTEGRATION);
        processing.translate(UUID.randomUUID(),new Translator.Request("A fictional 🌙.",Language.EN_IN,Language.HI_IN));
        assertEquals("A fictional 🌙.".length(),ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertEquals(1,calls.get());
    }
    @Test void eachNarrationPartNeedsItsOwnReservationAndPartTwoCannotBorrowDemoFunds() {
        response = "{\"audios\":[\"" + Base64.getEncoder().encodeToString(wav()) + "\"]}";
        PriceBounds expensive = new PriceBounds(Map.of(Service.NARRATION, new PriceBounds.Rate(20_000_000, 1, 0)), null, null);
        var processing = processing(expensive, Duration.ofSeconds(1), Allowance.BETA);
        UUID playback = UUID.randomUUID();
        assertArrayEquals(wav(), processing.narrate(UUID.randomUUID(), narration(playback, 0, "A")).bytes());
        assertEquals("BUDGET_EXHAUSTED", assertThrows(StoryFailure.class,
            () -> processing.narrate(UUID.randomUUID(), narration(playback, 1, "B"))).code());
        assertEquals(1, calls.get()); assertEquals(1, ledger.status().operationCount());
        assertEquals(0, ledger.status().allowances().get(Allowance.DEMONSTRATION).reserved());
    }
    @Test void timeoutHoldsTheDebitAndBlocksTheNextActionWithoutRetry() {
        delay = 700;
        var processing = processing(prices(), Duration.ofMillis(150), Allowance.INTEGRATION);
        assertEquals("PROVIDER_TIMEOUT", assertThrows(StoryFailure.class,
            () -> processing.translate(UUID.randomUUID(), translation())).code());
        assertStoppedAndRetained(processing);
    }
    @Test void quotaFailureStopsEveryAllowanceAndKeepsItsReservation() {
        responseStatus = 402; response = "PRIVATE_DIARY_MARKER fictional-test-credential";
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        StoryFailure failure = assertThrows(StoryFailure.class, () -> processing.translate(UUID.randomUUID(), translation()));
        assertEquals("PROVIDER_QUOTA_EXHAUSTED", failure.code());
        assertFalse(failure.toString().contains("PRIVATE_DIARY_MARKER"));
        assertEquals("PAYMENT_REQUIRED", ledger.status().reason());
        assertStoppedAndRetained(processing);
    }
    @Test void malformedChargedResponseStopsRatherThanReleasingTheDebit() {
        response = "{\"translated_text\":13}";
        var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
        assertEquals("INVALID_PROVIDER_RESPONSE", assertThrows(StoryFailure.class,
            () -> processing.translate(UUID.randomUUID(), translation())).code());
        assertStoppedAndRetained(processing);
    }
    @Test void rejectionLogsOnlyProtocolMetadataAndKeepsItsReservation() {
        var logger = (ch.qos.logback.classic.Logger) org.slf4j.LoggerFactory.getLogger(PaidProcessing.class);
        var captured = new ch.qos.logback.core.read.ListAppender<ch.qos.logback.classic.spi.ILoggingEvent>();
        captured.setContext(logger.getLoggerContext()); captured.start(); logger.addAppender(captured);
        try {
            responseStatus = 422;
            response = "PRIVATE_PROVIDER_BODY fictional-test-credential";
            var processing = processing(prices(), Duration.ofSeconds(1), Allowance.INTEGRATION);
            assertEquals("PROVIDER_REQUEST_REJECTED", assertThrows(StoryFailure.class,
                () -> processing.translate(UUID.randomUUID(), translation())).code());
            String messages = captured.list.stream().map(event -> event.getFormattedMessage()).collect(java.util.stream.Collectors.joining("\n"));
            assertTrue(messages.contains("service=TRANSLATION"));
            assertTrue(messages.contains("category=HTTP"));
            assertTrue(messages.contains("upstreamStatus=422"));
            assertTrue(messages.contains("reservationRetained=true"));
            assertFalse(messages.contains("PRIVATE_PROVIDER_BODY"));
            assertFalse(messages.contains("fictional-test-credential"));
            assertFalse(messages.contains(translation().text()));
            assertTrue(captured.list.stream().allMatch(event -> event.getThrowableProxy() == null));
            assertStoppedAndRetained(processing);
        } finally { logger.detachAppender(captured); captured.stop(); }
    }
    @Test void cancellationAfterDispatchKeepsTheReservationAndStopsNewWork() throws Exception {
        delay = 1000;
        var processing = processing(prices(), Duration.ofSeconds(2), Allowance.INTEGRATION);
        CountDownLatch finished = new CountDownLatch(1);
        try (var executor = Executors.newSingleThreadExecutor()) {
            var future = executor.submit(() -> {
                try { processing.translate(UUID.randomUUID(), translation()); }
                catch (StoryFailure expected) { /* Cancellation is an uncertain potentially charged action. */ }
                finally { finished.countDown(); }
            });
            assertTrue(received.await(2, TimeUnit.SECONDS));
            future.cancel(true);
            assertTrue(finished.await(2, TimeUnit.SECONDS));
            assertStoppedAndRetained(processing);
        }
    }
    private void assertStoppedAndRetained(PaidProcessing processing) {
        assertTrue(ledger.status().stopped());
        assertEquals(15, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        assertThrows(StoryFailure.class, () -> processing.translate(UUID.randomUUID(), translation()));
        assertEquals(1, calls.get());
    }
    private PaidProcessing processing(PriceBounds prices, Duration timeout, Allowance allowance) {
        return PaidProcessing.rehearse(endpoint, "fictional-test-credential", VOICES, ledger, prices, allowance, "bulbul:v4-pro", timeout);
    }
    private PriceBounds prices() {
        var one = new PriceBounds.Rate(1, 1, 0);
        return new PriceBounds(Map.of(Service.TRANSCRIPTION, one, Service.TRANSLATION, one, Service.NARRATION, one), one, one);
    }
    private Request comedy() { return new Request("The fictional door waited.", Style.COMEDY, Language.EN_IN, null); }
    private Translator.Request translation() { return new Translator.Request("Fictional door.", Language.EN_IN, Language.HI_IN); }
    private Narrator.Request narration(UUID playback, int index, String text) {
        return new Narrator.Request(playback, index, 2, Language.EN_IN, "fictional_en_story", Narrator.Delivery.PLAIN, text, null, null, 1);
    }
    private byte[] wav() {
        byte[] bytes = new byte[364];
        ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
            .put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(bytes.length - 8).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII))
            .putInt(16).putShort((short) 1).putShort((short) 1).putInt(16000).putInt(32000).putShort((short) 2).putShort((short) 16)
            .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(320);
        return bytes;
    }
}

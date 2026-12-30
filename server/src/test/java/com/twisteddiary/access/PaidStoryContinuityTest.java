package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.story.*;
import com.twisteddiary.story.StoryContracts.*;
import java.net.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.atomic.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class PaidStoryContinuityTest {
    @TempDir Path temporary;
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private Context context(List<RecentChapter> recent, List<String> closed) {
        return new Context("A fictional city.", "The Keeper", List.of(), "A gate was chosen.", "What waits?", null, null, recent, closed, "The gate stayed open.");
    }
    private Request request(Context context) { return new Request("A fictional lamp was repaired.", Style.FANTASY, Language.EN_IN, context); }
    private void exercise(String nextThread, java.util.function.BiConsumer<PaidProcessing, AtomicReference<byte[]>> check) throws Exception {
        var captured = new AtomicReference<byte[]>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v2/chat/completions", exchange -> {
            captured.set(exchange.getRequestBody().readAllBytes());
            var proposal = new LinkedHashMap<String,Object>();
            proposal.put("bookTitle", null); proposal.put("alias", null); proposal.put("detail", null);
            proposal.put("recap", "A repaired lamp lit the path."); proposal.put("thread", nextThread); proposal.put("resolvesPreviousThread", false);
            String content = JSON.writeValueAsString(Map.of("title", "The Lamp", "scene", "A lamp lit the path.", "proposal", proposal));
            byte[] body = JSON.writeValueAsBytes(Map.of("model", "sarvam-105b", "choices", List.of(Map.of("finish_reason", "stop", "message", Map.of("role", "assistant", "content", content)))));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length); exchange.getResponseBody().write(body); exchange.close();
        });
        server.start();
        Path database = Files.createDirectory(temporary.resolve("volume")).resolve("spending");
        Path anchor = Files.createDirectory(temporary.resolve("independent")).resolve("state");
        UUID id = BudgetProvisioner.provision(database, anchor);
        var rate = new PriceBounds.Rate(1, 1, 0);
        try (var ledger = SpendingLedger.open(database, anchor, id);
             var processing = PaidProcessing.rehearse(URI.create("http://127.0.0.1:" + server.getAddress().getPort()),
                 "fictional-continuity-key", Set.of(), ledger, new PriceBounds(Map.of(), rate, rate), Allowance.INTEGRATION, "bulbul:v4-pro", Duration.ofSeconds(2))) {
            check.accept(processing, captured);
            if (captured.get() != null) {
                assertEquals(1, ledger.status().operationCount());
                assertEquals(captured.get().length + 1024L + 768, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
            } else assertEquals(0, ledger.status().operationCount());
        } finally { server.stop(0); }
    }
    @Test void forwardsReviewedHistoryAndReservesForTheCompletePrompt() throws Exception {
        exercise(null, (processing, captured) -> {
            var recent = List.of(new RecentChapter("The Gate", "The gate was closed when they arrived."));
            processing.story(UUID.randomUUID(), request(context(recent, List.of("Which door?"))));
            var body = JSON.readTree(captured.get());
            var data = JSON.readTree(body.at("/messages/1/content").asString());
            assertEquals("The gate was closed when they arrived.", data.at("/context/recentChapters/0/opening").asString());
            assertEquals("Which door?", data.at("/context/resolvedThreads/0").asString());
            assertEquals("The gate stayed open.", data.at("/context/lastSceneEnding").asString());
            assertTrue(body.at("/response_format/json_schema/schema/properties/proposal/required").toString().contains("resolvesPreviousThread"));
        });
    }
    @Test void invalidHistoryIsRejectedBeforeReservationOrTransport() throws Exception {
        exercise(null, (processing, captured) -> {
            for (Context invalid : List.of(context(Collections.nCopies(4, new RecentChapter("Gate", "A closed gate.")), List.of()),
                    context(List.of(), List.of("a", "b", "c", "d")),
                    new Context("A city.", null, List.of(), null, null, null, null, null, null, "😀".repeat(161)))) {
                var failure = assertThrows(StoryFailure.class, () -> processing.story(UUID.randomUUID(), request(invalid)));
                assertEquals("INVALID_STORY_REQUEST", failure.code()); assertEquals(422, failure.status());
            }
            assertNull(captured.get());
        });
    }
    @Test void aReopenedQuestionIsRejectedWithoutRetryAndKeepsTheReservation() throws Exception {
        exercise("Which door?", (processing, captured) -> {
            var failure = assertThrows(StoryFailure.class, () -> processing.story(UUID.randomUUID(), request(context(List.of(), List.of("Which door?")))));
            assertEquals("STORY_THREAD_REOPENED", failure.code());
            assertNotNull(captured.get()); assertFalse(processing.available());
        });
    }
}

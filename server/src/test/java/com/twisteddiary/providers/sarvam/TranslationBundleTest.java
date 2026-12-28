package com.twisteddiary.providers.sarvam;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.TranslationValidator;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class TranslationBundleTest {
    private final JsonMapper mapper = JsonMapper.builder().build();
    private byte[] request(String names) {
        return ("{\"title\":\"A Quiet Crossing\",\"text\":\"Kaelen waited at Blue Door. He did not send the letter.\","
            + "\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\",\"preserveNames\":" + names + "}").getBytes(StandardCharsets.UTF_8);
    }

    @Test void translatesTitleAndSceneTogetherAndRestoresReviewedNamesExactly() throws Exception {
        run(false);
    }
    @Test void missingNamePlaceholderRejectsTheBundleWithoutARepairRequest() throws Exception {
        run(true);
    }
    private void run(boolean loseName) throws Exception {
        List<String> inputs = new ArrayList<>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/translate", exchange -> {
            var body = mapper.readTree(exchange.getRequestBody().readAllBytes());
            String input = body.get("input").stringValue(); inputs.add(input);
            assertEquals("mayura:v1", body.get("model").stringValue());
            assertEquals("modern-colloquial", body.get("mode").stringValue());
            assertEquals("fully-native", body.get("output_script").stringValue());
            assertEquals("international", body.get("numerals_format").stringValue());
            assertFalse(input.contains("Kaelen")); assertFalse(input.contains("Blue Door"));
            String translated = "एक शांत पड़ाव";
            if (inputs.size() == 2) {
                var tokens = Pattern.compile("[0-9]{10}").matcher(input).results().map(result -> result.group()).toList();
                translated = loseName ? "यात्री ने पत्र नहीं भेजा।" : tokens.get(0) + " ने " + tokens.get(1) + " पर इंतज़ार किया। उसने पत्र नहीं भेजा।";
            }
            byte[] bytes = mapper.writeValueAsBytes(java.util.Map.of("translated_text", translated, "source_language_code", "en-IN", "request_id", "fictional-id"));
            exchange.getResponseHeaders().set("Content-Type", "application/json"); exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes); exchange.close();
        }); server.start();
        try {
            var adapter = SarvamRehearsal.create(URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/"), "fictional-bundle-key", Set.of()).translation();
            var command = TranslationValidator.request(request("[\"Kaelen\",\"Blue Door\"]"));
            if (loseName) assertThrows(RuntimeException.class, () -> adapter.translate(command));
            else {
                var result = mapper.valueToTree(adapter.translate(command));
                assertEquals("एक शांत पड़ाव", result.get("title").stringValue());
                assertEquals("Kaelen ने Blue Door पर इंतज़ार किया। उसने पत्र नहीं भेजा।", result.get("text").stringValue());
            }
            assertEquals(2, inputs.size()); assertEquals("A Quiet Crossing", inputs.getFirst());
        } finally { server.stop(0); }
    }

    @Test void namesMustBePresentInTheVisibleTitleOrSceneAndCannotCarryHiddenContext() {
        var failure = assertThrows(StoryFailure.class, () -> TranslationValidator.request(request("[\"Unreviewed Palace\"]")));
        assertEquals(422, failure.status());
    }

    @Test void hindiTitleAndSceneUseIdiomaticNativeOutputWithoutChangingTheirInput() throws Exception {
        var sent = new ArrayList<tools.jackson.databind.JsonNode>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/translate", exchange -> {
            sent.add(mapper.readTree(exchange.getRequestBody().readAllBytes()));
            byte[] result = mapper.writeValueAsBytes(java.util.Map.of("translated_text",
                sent.size() == 1 ? "अनभेजा प्रस्ताव" : "उसने प्रस्ताव नहीं भेजा।"));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, result.length); exchange.getResponseBody().write(result); exchange.close();
        });
        server.start();
        try {
            var adapter = SarvamRehearsal.create(URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/"),
                "fictional-hindi-style", Set.of()).translation();
            var command = new com.twisteddiary.translation.Translator.Request("He did not send the proposal.",
                Language.EN_IN, Language.HI_IN, "The Unsent Proposal", List.of());
            var result = adapter.translate(command);
            assertEquals("अनभेजा प्रस्ताव", result.title());
            assertEquals("उसने प्रस्ताव नहीं भेजा।", result.text());
            assertEquals(2, sent.size());
            assertEquals("The Unsent Proposal", sent.get(0).get("input").stringValue());
            assertEquals("He did not send the proposal.", sent.get(1).get("input").stringValue());
            for (var body : sent) {
                assertEquals("mayura:v1", body.get("model").stringValue());
                assertEquals("modern-colloquial", body.path("mode").asString());
                assertEquals("fully-native", body.path("output_script").asString());
                assertEquals("international", body.path("numerals_format").asString());
            }
        } finally { server.stop(0); }
    }

    @Test void anEnglishTranslationDoesNotInheritHindiTransliterationSettings() throws Exception {
        var sent = new ArrayList<tools.jackson.databind.JsonNode>();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/translate", exchange -> {
            sent.add(mapper.readTree(exchange.getRequestBody().readAllBytes()));
            byte[] result = mapper.writeValueAsBytes(java.util.Map.of("translated_text",
                sent.size() == 1 ? "The Unsent Proposal" : "The traveller did not send the proposal."));
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, result.length); exchange.getResponseBody().write(result); exchange.close();
        });
        server.start();
        try {
            var adapter = SarvamRehearsal.create(URI.create("http://127.0.0.1:" + server.getAddress().getPort() + "/"),
                "fictional-reverse-language", Set.of()).translation();
            var command = new com.twisteddiary.translation.Translator.Request("यात्री ने प्रस्ताव नहीं भेजा।",
                Language.HI_IN, Language.EN_IN, "अनभेजा प्रस्ताव", List.of());
            var result = adapter.translate(command);
            assertEquals("The Unsent Proposal", result.title());
            assertEquals("The traveller did not send the proposal.", result.text());
            assertEquals(2, sent.size());
            assertEquals("अनभेजा प्रस्ताव", sent.get(0).path("input").asString());
            assertEquals("यात्री ने प्रस्ताव नहीं भेजा।", sent.get(1).path("input").asString());
            for (var body : sent) {
                assertEquals("classic-colloquial", body.path("mode").asString());
                assertFalse(body.has("output_script"));
                assertEquals("hi-IN", body.path("source_language_code").asString());
                assertEquals("en-IN", body.path("target_language_code").asString());
            }
        } finally { server.stop(0); }
    }
}

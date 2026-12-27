package com.twisteddiary.providers.sarvam;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.speech.WavValidator;
import com.twisteddiary.text.PlainText;
import com.twisteddiary.translation.TranslationValidator;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.time.Duration;
import java.util.Set;
import java.util.UUID;
import java.util.Map;
import tools.jackson.databind.json.JsonMapper;

/** Explicit loopback rehearsal entry point; never a Spring component or a live configuration. */
public final class SarvamRehearsal {
    private SarvamRehearsal() {}
    public record VoicePair(String model, String speaker, StoryContracts.Language language) {}
    public record Adapters(StoryGenerator story, Transcriber transcription, Translator translation,
            Narrator proNarrator, Narrator flashNarrator) {}
    public static Adapters create(URI endpoint, String fictionalCredential, Set<VoicePair> verifiedVoices) {
        return create(endpoint, fictionalCredential, verifiedVoices, null);
    }
    public static Adapters create(URI endpoint, String fictionalCredential, Set<VoicePair> verifiedVoices, Duration timeout) {
        validateEndpoint(endpoint);
        validateCredential(fictionalCredential);
        if (timeout != null && (timeout.isNegative() || timeout.isZero() || timeout.compareTo(Duration.ofSeconds(90)) > 0))
            throw new IllegalArgumentException("The rehearsal timeout is outside the bounded range.");
        Set<VoicePair> voices = Set.copyOf(verifiedVoices);
        for (VoicePair voice : voices) if (voice.language() == null || voice.speaker() == null
                || !voice.speaker().matches("[a-z][a-z0-9_]{0,79}")
                || voice.model() == null || !Set.of("bulbul:v4-pro", "bulbul:v4-flash").contains(voice.model()))
            throw new IllegalArgumentException("The rehearsal voice pair is invalid.");
        var story = new SarvamTransport(endpoint, fictionalCredential, duration(timeout, 30));
        var speech = new SarvamTransport(endpoint, fictionalCredential, duration(timeout, 20));
        var pro = new SarvamTransport(endpoint, fictionalCredential, duration(timeout, 90));
        var flash = new SarvamTransport(endpoint, fictionalCredential, duration(timeout, 20));
        return new Adapters(request -> story(story, request), request -> transcribe(speech, request),
                request -> translate(speech, request), new SarvamNarrator(pro, voices, "bulbul:v4-pro"),
                new SarvamNarrator(flash, voices, "bulbul:v4-flash"));
    }
    public static long storyBound(StoryContracts.Request request) {
        return SarvamPrompt.body(request).length + 1024L;
    }
    static void validateEndpoint(URI endpoint) {
        if (endpoint == null || !"http".equals(endpoint.getScheme())
                || endpoint.getHost() == null || !Set.of("127.0.0.1", "[::1]", "::1").contains(endpoint.getHost())
                || endpoint.getPort() < 1 || endpoint.getPort() > 65535 || endpoint.getUserInfo() != null
                || endpoint.getQuery() != null || endpoint.getFragment() != null
                || !(endpoint.getPath().isEmpty() || endpoint.getPath().equals("/"))) {
            throw new IllegalArgumentException("Only a literal loopback rehearsal root is allowed.");
        }
    }
    static void validateCredential(String credential) {
        if (credential == null || !credential.matches("fictional-[A-Za-z0-9._-]{1,110}"))
            throw new IllegalArgumentException("Only an explicit fictional rehearsal credential is allowed.");
    }
    private static Duration duration(Duration override, int seconds) {
        Duration normal = Duration.ofSeconds(seconds);
        return override != null && override.compareTo(normal) < 0 ? override : normal;
    }
    static StoryContracts.Response story(SarvamTransport transport, StoryContracts.Request request) {
        byte[] payload = SarvamPrompt.body(request);
        var result = transport.post("/v2/chat/completions", payload, "application/json", 65536);
        if (!"sarvam-105b".equals(result.path("model").asString(""))) throw SarvamTransport.invalid();
        var choices = result.get("choices");
        if (choices == null || !choices.isArray() || choices.size() != 1) throw SarvamTransport.invalid();
        var choice = choices.get(0);
        var message = choice.get("message");
        if (!"stop".equals(choice.path("finish_reason").asString("")) || message == null || !message.isObject()
                || !"assistant".equals(message.path("role").asString("")) || !message.path("content").isString()
                || message.hasNonNull("tool_calls") || message.hasNonNull("function_call") || message.hasNonNull("refusal"))
            throw SarvamTransport.invalid();
        try { return new StoryPayloadValidator().response(message.get("content").stringValue().getBytes(StandardCharsets.UTF_8), request); }
        catch (StoryFailure failure) {
            if (failure.code().equals("STORY_REQUIREMENT_UNMET")) throw failure;
            throw SarvamTransport.invalid();
        }
    }
    static Transcriber.Response transcribe(SarvamTransport transport, Transcriber.Request request) {
        if (request == null || request.wav() == null || request.mode() == null) throw invalidInput("INVALID_TRANSCRIPTION_REQUEST");
        WavValidator.validate(request.wav());
        String boundary = "daysretold" + UUID.randomUUID().toString().replace("-", "");
        var body = new ByteArrayOutputStream();
        append(body, "--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"recording.wav\"\r\nContent-Type: audio/wav\r\n\r\n");
        body.writeBytes(request.wav());
        for (var field : Map.of("model", "saaras:v4", "mode", request.mode() == Transcriber.Mode.CODEMIX ? "codemix" : "transcribe", "language_code", "unknown").entrySet()) {
            append(body, "\r\n--" + boundary + "\r\nContent-Disposition: form-data; name=\"" + field.getKey() + "\"\r\n\r\n" + field.getValue());
        }
        append(body, "\r\n--" + boundary + "--\r\n");
        var result = transport.post("/speech-to-text", body.toByteArray(), "multipart/form-data; boundary=" + boundary, 65536);
        var transcript = result.get("transcript");
        var language = result.get("language_code");
        if (transcript == null || !transcript.isString() || !PlainText.valid(transcript.stringValue(), 8000)
                || language == null || !(language.isNull() || language.isString())) throw SarvamTransport.invalid();
        String detected = language.isNull() ? null : language.stringValue();
        if (detected != null && !detected.matches("[a-z]{2,3}-[A-Z]{2}")) throw SarvamTransport.invalid();
        return new Transcriber.Response(transcript.stringValue(), detected);
    }
    static Translator.Response translate(SarvamTransport transport, Translator.Request request) {
        if (request == null || request.sourceLanguage() == null || request.targetLanguage() == null || request.sourceLanguage() == request.targetLanguage())
            throw invalidInput("INVALID_TRANSLATION_REQUEST");
        TranslationValidator.clean(request.text(), 1000, false);
        byte[] payload = JsonMapper.builder().build().writeValueAsBytes(Map.of("model", "mayura:v1", "input", request.text(),
                "source_language_code", SarvamPrompt.language(request.sourceLanguage()), "target_language_code", SarvamPrompt.language(request.targetLanguage())));
        var result = transport.post("/translate", payload, "application/json", 65536);
        try { return new Translator.Response(TranslationValidator.clean(result.get("translated_text"), 4000, true)); }
        catch (StoryFailure ignored) { throw SarvamTransport.invalid(); }
    }
    private static void append(ByteArrayOutputStream body, String text) { body.writeBytes(text.getBytes(StandardCharsets.US_ASCII)); }
    static StoryFailure invalidInput(String code) { return new StoryFailure(422, code, false); }
}

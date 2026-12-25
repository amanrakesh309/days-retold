package com.twisteddiary.api;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.providers.FixtureServices;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.speech.WavValidator;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.TranslationValidator;
import com.twisteddiary.translation.Translator;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class FixtureServicesController {
    private final RuntimeMode runtime;
    private final FixtureServices service;
    public FixtureServicesController(RuntimeMode runtime, FixtureServices service) {
        this.runtime = runtime; this.service = service;
    }
    @PostMapping(value="/api/v1/transcriptions", consumes="audio/wav")
    public ResponseEntity<Transcriber.Response> transcribe(HttpServletRequest request) throws IOException {
        UUID operation = ReviewedOperation.action(request, runtime);
        var parameters = request.getParameterMap();
        String[] modeValues = parameters.get("mode");
        if (parameters.size() != 1 || modeValues == null || modeValues.length != 1) throw new StoryFailure(400, "INVALID_REQUEST", false);
        var mode = switch (modeValues[0]) {
            case "transcribe" -> Transcriber.Mode.TRANSCRIBE;
            case "codemix" -> Transcriber.Mode.CODEMIX;
            default -> throw new StoryFailure(400, "INVALID_REQUEST", false);
        };
        byte[] wav = ReviewedOperation.body(request, WavValidator.MAX_BYTES);
        WavValidator.validate(wav);
        return fixture(operation, service.transcribe(operation, new Transcriber.Request(wav, mode)));
    }
    @PostMapping(value="/api/v1/translations", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Translator.Response> translate(HttpServletRequest request) throws IOException {
        UUID operation = ReviewedOperation.action(request, runtime);
        if (!request.getParameterMap().isEmpty()) throw new StoryFailure(400, "INVALID_REQUEST", false);
        var body = TranslationValidator.request(ReviewedOperation.body(request, 32768));
        return fixture(operation, service.translate(operation, body));
    }
    private static <T> ResponseEntity<T> fixture(UUID operation, T body) {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).header("Cache-Control", "no-store")
                .header("X-Provider", "fixture").header("X-Model", "fixture-v1")
                .header("X-Operation-Id", operation.toString()).body(body);
    }
}

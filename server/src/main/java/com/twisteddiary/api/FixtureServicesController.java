package com.twisteddiary.api;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.access.PaidProcessing;
import com.twisteddiary.access.ProcessingMode;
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
    private final PaidProcessing paid;
    private final ProcessingMode mode;
    public FixtureServicesController(RuntimeMode runtime, FixtureServices service, PaidProcessing paid, ProcessingMode mode) {
        this.runtime = runtime; this.service = service;
        this.paid=paid; this.mode=mode;
    }
    @PostMapping(value="/api/v1/transcriptions", consumes="audio/wav")
    public ResponseEntity<Transcriber.Response> transcribe(HttpServletRequest request) throws IOException {
        UUID operation = ReviewedOperation.action(request, mode.current());
        var parameters = request.getParameterMap();
        String[] modeValues = parameters.get("mode");
        if (!java.util.Set.of("mode","language").containsAll(parameters.keySet()) || modeValues == null || modeValues.length != 1
                || parameters.containsKey("language") && parameters.get("language").length != 1) throw new StoryFailure(400, "INVALID_REQUEST", false);
        var mode = switch (modeValues[0]) {
            case "transcribe" -> Transcriber.Mode.TRANSCRIBE;
            case "codemix" -> Transcriber.Mode.CODEMIX;
            default -> throw new StoryFailure(400, "INVALID_REQUEST", false);
        };
        String languageCode=parameters.containsKey("language")?parameters.get("language")[0]:"unknown";
        if (!com.twisteddiary.language.LanguageSupport.inputSpeech(languageCode)
                || !runtime.profile().equals("sarvam") && !languageCode.equals("unknown") && !com.twisteddiary.language.LanguageSupport.FIXTURES.contains(languageCode)) throw new StoryFailure(400,"INVALID_REQUEST",false);
        byte[] wav = ReviewedOperation.body(request, WavValidator.MAX_BYTES);
        WavValidator.validate(wav);
        var body=new Transcriber.Request(wav,mode,languageCode);
        return result(operation,"saaras:v4", runtime.profile().equals("sarvam") ? paid.transcribe(operation,body) : service.transcribe(operation,body));
    }
    @PostMapping(value="/api/v1/translations", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Translator.Response> translate(HttpServletRequest request) throws IOException {
        UUID operation = ReviewedOperation.action(request, mode.current());
        if (!request.getParameterMap().isEmpty()) throw new StoryFailure(400, "INVALID_REQUEST", false);
        var body = TranslationValidator.request(ReviewedOperation.body(request, 32768));
        if (!runtime.profile().equals("sarvam") && (!com.twisteddiary.language.LanguageSupport.FIXTURES.contains(body.sourceLanguage().code()) || !com.twisteddiary.language.LanguageSupport.FIXTURES.contains(body.targetLanguage().code()))) throw new StoryFailure(422,"INVALID_TRANSLATION_REQUEST",false);
        return result(operation,"mayura:v1", runtime.profile().equals("sarvam") ? paid.translate(operation,body) : service.translate(operation,body));
    }
    private <T> ResponseEntity<T> result(UUID operation, String model, T body) {
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).header("Cache-Control", "no-store")
                .header("X-Provider", runtime.profile().equals("sarvam") ? "sarvam" : "fixture").header("X-Model", runtime.profile().equals("sarvam") ? model : "fixture-v1")
                .header("X-Operation-Id", operation.toString()).body(body);
    }
}

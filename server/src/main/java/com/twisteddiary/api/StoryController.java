package com.twisteddiary.api;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.config.LocalOllamaSettings;
import com.twisteddiary.access.PaidProcessing;
import com.twisteddiary.access.ProcessingMode;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.story.StoryService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class StoryController {
    private static final int MAX_REQUEST_BYTES = 32768;
    private final RuntimeMode runtime;
    private final StoryPayloadValidator validator;
    private final StoryService service;
    private final PaidProcessing paid;
    private final ProcessingMode mode;
    private final LocalOllamaSettings local;
    public StoryController(RuntimeMode runtime, StoryPayloadValidator validator, StoryService service, PaidProcessing paid, ProcessingMode mode, LocalOllamaSettings local) {
        this.runtime = runtime; this.validator = validator; this.service = service;
        this.paid=paid; this.mode=mode;
        this.local=local;
    }
    @PostMapping(value="/api/v1/stories", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StoryContracts.Response> generate(HttpServletRequest request) throws IOException {
        UUID operation=ReviewedOperation.action(request, mode.current());
        if (!request.getParameterMap().isEmpty()) throw new StoryFailure(400,"INVALID_REQUEST",false);
        var body=validator.request(ReviewedOperation.body(request,MAX_REQUEST_BYTES));
        if (!runtime.profile().equals("sarvam") && !com.twisteddiary.language.LanguageSupport.FIXTURES.contains(body.language().code())) throw new StoryFailure(422,"INVALID_STORY_REQUEST",false);
        var result = runtime.profile().equals("sarvam") ? paid.story(operation,body) : service.generate(operation,body);
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).header("Cache-Control", "no-store")
                .header("X-Provider", runtime.profile().equals("sarvam") ? "sarvam" : runtime.profile().equals("mock") ? "fixture" : "ollama")
                .header("X-Model", runtime.profile().equals("sarvam") ? "sarvam-105b" : runtime.profile().equals("mock") ? "fixture-v1" : local.model())
                .header("X-Operation-Id", operation.toString()).body(result);
    }
}

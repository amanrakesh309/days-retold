package com.twisteddiary.api;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.story.StoryService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.Collections;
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
    public StoryController(RuntimeMode runtime, StoryPayloadValidator validator, StoryService service) {
        this.runtime = runtime; this.validator = validator; this.service = service;
    }
    @PostMapping(value="/api/v1/stories", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StoryContracts.Response> generate(HttpServletRequest request) throws IOException {
        String mode = header(request, "X-Expected-Mode");
        String id = header(request, "Idempotency-Key");
        UUID operation;
        try {
            operation = UUID.fromString(id);
            if (!operation.toString().equals(id.toLowerCase(java.util.Locale.ROOT))) throw new IllegalArgumentException();
        } catch (IllegalArgumentException ignored) { throw new StoryFailure(400, "INVALID_REQUEST", false); }
        request.setAttribute(RequestBoundaryFilter.OPERATION_ID, operation.toString());
        if (!mode.equals(runtime.effectiveMode())) throw new StoryFailure(409, "MODE_CHANGED", false);
        if (request.getContentLengthLong() > MAX_REQUEST_BYTES) throw new StoryFailure(413, "REQUEST_TOO_LARGE", false);
        byte[] bytes = request.getInputStream().readNBytes(MAX_REQUEST_BYTES + 1);
        if (bytes.length > MAX_REQUEST_BYTES) throw new StoryFailure(413, "REQUEST_TOO_LARGE", false);
        var result = service.generate(operation, validator.request(bytes));
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).header("Cache-Control", "no-store")
                .header("X-Provider", runtime.profile().equals("mock") ? "fixture" : "ollama")
                .header("X-Model", runtime.profile().equals("mock") ? "fixture-v1" : "qwen3:8b")
                .header("X-Operation-Id", operation.toString()).body(result);
    }
    private static String header(HttpServletRequest request, String name) {
        var values = Collections.list(request.getHeaders(name));
        if (values.size() != 1 || values.getFirst().isBlank()) throw new StoryFailure(400, "INVALID_REQUEST", false);
        return values.getFirst();
    }
}

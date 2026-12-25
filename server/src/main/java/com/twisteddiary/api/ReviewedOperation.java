package com.twisteddiary.api;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.story.StoryFailure;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.Collections;
import java.util.UUID;

/** Shared consent-bound action headers. Never derives a destination or stores request content. */
final class ReviewedOperation {
    private ReviewedOperation() {}
    static UUID action(HttpServletRequest request, RuntimeMode runtime) {
        return action(request,runtime.effectiveMode());
    }
    static UUID action(HttpServletRequest request, String effectiveMode) {
        String mode = header(request, "X-Expected-Mode");
        String id = header(request, "Idempotency-Key");
        UUID operation;
        try {
            operation = UUID.fromString(id);
            if (!operation.toString().equals(id.toLowerCase(java.util.Locale.ROOT))) throw new IllegalArgumentException();
        } catch (IllegalArgumentException ignored) { throw new StoryFailure(400, "INVALID_REQUEST", false); }
        request.setAttribute(RequestBoundaryFilter.OPERATION_ID, operation.toString());
        if (!mode.equals(effectiveMode)) throw new StoryFailure(409, "MODE_CHANGED", false);
        return operation;
    }
    static byte[] body(HttpServletRequest request, int maxBytes) throws IOException {
        if (request.getContentLengthLong() > maxBytes) throw new StoryFailure(413, "REQUEST_TOO_LARGE", false);
        byte[] bytes = request.getInputStream().readNBytes(maxBytes + 1);
        if (bytes.length > maxBytes) throw new StoryFailure(413, "REQUEST_TOO_LARGE", false);
        return bytes;
    }
    private static String header(HttpServletRequest request, String name) {
        var values = Collections.list(request.getHeaders(name));
        if (values.size() != 1 || values.getFirst().isBlank()) throw new StoryFailure(400, "INVALID_REQUEST", false);
        return values.getFirst();
    }
}

package com.twisteddiary.api;

import com.twisteddiary.story.StoryFailure;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public final class ApiExceptionHandler {
    @ExceptionHandler(StoryFailure.class)
    public ResponseEntity<ApiError> story(StoryFailure failure, HttpServletRequest request) {
        String message = switch (failure.code()) {
            case "MODE_CHANGED" -> "The processing mode changed. Review this action again.";
            case "DUPLICATE_OPERATION" -> "This action was already submitted. Check the previous result.";
            case "REQUEST_TOO_LARGE" -> "This request is too large.";
            case "INVALID_AUDIO" -> "This recording could not be read. Record again or continue typing.";
            case "INVALID_TRANSLATION_REQUEST" -> "Review the displayed passage and language pair before translating.";
            case "INVALID_NARRATION_REQUEST", "UNSUPPORTED_VOICE" -> "This narration setting is unavailable. Review the voice, language and passage.";
            case "PROVIDER_TIMEOUT" -> "The service did not finish. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_QUOTA_EXHAUSTED", "BUDGET_EXHAUSTED", "SESSION_OPERATION_LIMIT", "SPENDING_STOPPED", "SPENDING_UNAVAILABLE", "PRICE_UNAVAILABLE" -> "New processing is paused. Saved text and cached playback remain available.";
            case "PROVIDER_AUTHENTICATION_FAILED" -> "The provider did not accept the server credential. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_ACCESS_DENIED" -> "The provider denied access to this service. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_REQUEST_REJECTED" -> "The provider rejected this request. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_RATE_LIMITED" -> "The provider limited this request. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_DNS_FAILED" -> "The server could not resolve the provider address. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_TLS_FAILED" -> "The server could not verify a secure provider connection. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_CONNECT_FAILED", "PROVIDER_CONNECTION_FAILED" -> "The server could not complete the provider connection. Processing is paused for operator review; your saved writing remains available.";
            case "PROVIDER_ACCESS_UNAVAILABLE", "PROVIDER_AUDIO_UNAVAILABLE", "PROVIDER_UNAVAILABLE" -> "This service is unavailable. Processing is paused for operator review; your saved writing remains available.";
            case "FIXTURE_UNAVAILABLE" -> "No matching fictional example is available. Your current text is unchanged.";
            case "LOCAL_MODEL_TIMEOUT" -> "The local story did not finish in time. Your saved entry is unchanged.";
            case "LOCAL_MODEL_UNAVAILABLE" -> "The local story service is unavailable. Your saved entry is unchanged.";
            case "INVALID_PROVIDER_RESPONSE" -> "The provider response could not be used. Your saved entry is unchanged.";
            case "STORY_REQUIREMENT_UNMET" -> "The story did not include the detail you required. Your saved entry and previous take are unchanged. Review before another attempt.";
            case "STORY_RECAP_UNCHANGED" -> "The story repeated the previous chapter's recap. Your saved entry and previous take are unchanged.";
            case "STORY_OPENING_REPEATED" -> "The story repeated a recent chapter opening. Your saved entry and previous take are unchanged.";
            case "STORY_THREAD_REOPENED" -> "The story reopened a resolved thread. Your saved entry and previous take are unchanged.";
            case "STORY_MEMORY_UNUSABLE" -> "The story returned an unusable memory note. Your saved entry and previous take are unchanged.";
            case "STORY_THREAD_RESOLUTION_INVALID" -> "The proposed thread resolution needs review. Your saved entry and previous take are unchanged.";
            case "STORY_MEANING_CHANGED" -> "The story did not preserve the past-tense meaning of your excerpt. Your saved entry and previous take are unchanged.";
            case "STORY_LANGUAGE_MISMATCH" -> failure.hindiTitleField() == StoryFailure.HindiTitleField.BOOK_TITLE
                ? "The proposed book title did not use the Hindi you selected. Your saved entry and previous take are unchanged."
                : "The story title did not use the Hindi you selected. Your saved entry and previous take are unchanged.";
            case "STORY_CUE_TEXT_UNEXPECTED" -> "Voice directions appeared in the story text. Your saved entry and previous take are unchanged.";
            case "STORY_UNREVIEWED_DETAIL" -> "The comedy added a duration outside your reviewed excerpt. Your saved entry and previous take are unchanged.";
            default -> "This request could not be completed.";
        };
        var response = ResponseEntity.status(failure.status()).contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Operation-Id", RequestBoundaryFilter.operationId(request));
        if (failure.hindiTitleField() != null) response.header("X-Validation-Field", failure.hindiTitleField().path());
        return response.body(new ApiError(failure.code(), message, failure.retryable(), RequestBoundaryFilter.operationId(request)));
    }
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handle(Exception exception, HttpServletRequest request) {
        int status = exception instanceof ErrorResponse error ? error.getStatusCode().value() : 500;
        if (status < 400 || status > 599) status = 500;
        return response(status, request);
    }

    static ResponseEntity<ApiError> response(int status, HttpServletRequest request) {
        String code = switch (status) {
            case 400 -> "INVALID_REQUEST"; case 401 -> "UNAUTHENTICATED"; case 403 -> "ACCESS_DENIED";
            case 404 -> "NOT_FOUND"; case 405 -> "METHOD_NOT_ALLOWED"; case 406 -> "NOT_ACCEPTABLE";
            case 413 -> "REQUEST_TOO_LARGE"; case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            default -> status >= 500 ? "SERVICE_UNAVAILABLE" : "INVALID_REQUEST";
        };
        String message = status == 404 ? "This resource was not found." : status >= 500
                ? "This service is unavailable. Please try again later." : "This request could not be completed.";
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(new ApiError(code, message, status >= 500, RequestBoundaryFilter.operationId(request)));
    }
}

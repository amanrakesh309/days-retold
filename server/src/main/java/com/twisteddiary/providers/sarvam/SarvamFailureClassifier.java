package com.twisteddiary.providers.sarvam;

import java.net.ConnectException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import javax.net.ssl.SSLException;
import com.twisteddiary.providers.sarvam.ProviderFailure.ProviderCode;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Only fixed categories escape this boundary. No message, ID, body or exception is retained. */
final class SarvamFailureClassifier {
    static final int MAX_ERROR_BYTES = 4096;
    private static final JsonMapper JSON = JsonMapper.builder().enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
        .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).build();
    private SarvamFailureClassifier() {}
    static ProviderCode code(byte[] bytes) {
        if (bytes == null || bytes.length == 0 || bytes.length > MAX_ERROR_BYTES) return ProviderCode.UNKNOWN;
        try {
            var root=JSON.readTree(bytes);var value=root.path("error").path("code");
            if (!value.isString()) return ProviderCode.UNKNOWN;
            return switch (value.stringValue()) {
                case "invalid_api_key_error" -> ProviderCode.INVALID_API_KEY;
                case "invalid_request_error" -> ProviderCode.INVALID_REQUEST;
                case "unprocessable_entity_error" -> ProviderCode.UNPROCESSABLE_ENTITY;
                case "not_found_error" -> ProviderCode.NOT_FOUND;
                case "insufficient_quota_error" -> ProviderCode.INSUFFICIENT_QUOTA;
                case "rate_limit_exceeded_error" -> ProviderCode.RATE_LIMIT_EXCEEDED;
                case "model_rate_limit_exceeded_error" -> ProviderCode.MODEL_RATE_LIMIT_EXCEEDED;
                case "seat_budget_exhausted_error" -> ProviderCode.SEAT_BUDGET_EXHAUSTED;
                case "internal_server_error" -> ProviderCode.INTERNAL_SERVER_ERROR;
                default -> ProviderCode.UNKNOWN;
            };
        } catch (RuntimeException ignored) { return ProviderCode.UNKNOWN; }
    }
    static ProviderFailure http(int status, ProviderCode provider) {
        String code=switch (status) {
            case 401 -> "PROVIDER_AUTHENTICATION_FAILED";
            case 403 -> provider == ProviderCode.INVALID_API_KEY ? "PROVIDER_AUTHENTICATION_FAILED" : "PROVIDER_ACCESS_DENIED";
            case 402 -> "PROVIDER_QUOTA_EXHAUSTED";
            case 400, 404, 405, 409, 413, 415, 422 -> "PROVIDER_REQUEST_REJECTED";
            case 408, 504 -> "PROVIDER_TIMEOUT";
            case 429 -> provider == ProviderCode.SEAT_BUDGET_EXHAUSTED ? "PROVIDER_QUOTA_EXHAUSTED" : "PROVIDER_RATE_LIMITED";
            case 503 -> provider == ProviderCode.RATE_LIMIT_EXCEEDED || provider == ProviderCode.MODEL_RATE_LIMIT_EXCEEDED ? "PROVIDER_RATE_LIMITED" : "PROVIDER_UNAVAILABLE";
            case 500, 502 -> "PROVIDER_UNAVAILABLE";
            default -> "INVALID_PROVIDER_RESPONSE";
        };
        int appStatus=code.equals("PROVIDER_TIMEOUT")?504:code.equals("INVALID_PROVIDER_RESPONSE")?502:503;
        boolean uncertain=status!=400 && status!=401 && status!=402 && status!=403 && status!=404 && status!=405 && status!=409 && status!=413 && status!=415 && status!=422;
        return new ProviderFailure(appStatus,code,uncertain,status,provider);
    }
    static ProviderFailure network(RuntimeException failure, boolean elapsedTimeout) {
        boolean timeout=elapsedTimeout, connect=false;
        Throwable cause=failure;
        for (int depth=0;cause!=null && depth<16;depth++,cause=cause.getCause()) {
            if (cause instanceof UnknownHostException) return new ProviderFailure(503,"PROVIDER_DNS_FAILED",true);
            if (cause instanceof SSLException) return new ProviderFailure(503,"PROVIDER_TLS_FAILED",true);
            if (cause instanceof SocketTimeoutException || cause instanceof java.net.http.HttpTimeoutException) timeout=true;
            if (cause instanceof ConnectException) connect=true;
        }
        return new ProviderFailure(timeout?504:503,timeout?"PROVIDER_TIMEOUT":connect?"PROVIDER_CONNECT_FAILED":"PROVIDER_CONNECTION_FAILED",true);
    }
}

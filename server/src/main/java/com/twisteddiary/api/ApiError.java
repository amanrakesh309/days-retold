package com.twisteddiary.api;

public record ApiError(String code, String message, boolean retryable, String operationId) {}

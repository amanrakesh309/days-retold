package com.twisteddiary.accounts;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import tools.jackson.databind.json.JsonMapper;

final class AccountResponses {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    record Error(String code, String message, boolean retryable, String operationId) {}
    static Error error(String code) {
        String message = switch (code) {
            case "SIGN_IN_FAILED" -> "The username or password is incorrect.";
            case "INVALID_ACCOUNT" -> "Check the username and display name. Use a password of 15–128 characters and matching confirmation.";
            case "ACCOUNT_UNAVAILABLE" -> "An account could not be created with those details. Try another username or sign in.";
            case "ALREADY_SIGNED_IN" -> "Sign out before creating another account.";
            case "REGISTRATION_DISABLED" -> "Account registration is unavailable on this installation.";
            case "CSRF_REQUIRED" -> "Your sign-in page expired. Refresh it and try again.";
            case "RATE_LIMITED" -> "Too many sign-in attempts. Wait a minute and try again.";
            default -> "Sign-in is temporarily unavailable. Your saved writing has not changed.";
        };
        return new Error(code, message, false, "");
    }
    static void failure(HttpServletResponse response, int status, String code) throws IOException {
        response.setStatus(status); response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8"); response.setHeader("Cache-Control", "no-store");
        response.getWriter().write(JSON.writeValueAsString(error(code)));
    }
    static void session(HttpServletResponse response, boolean authenticated) throws IOException {
        response.setStatus(200); response.setContentType("application/json");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write(authenticated ? "{\"authenticated\":true}" : "{\"authenticated\":false}");
    }
}

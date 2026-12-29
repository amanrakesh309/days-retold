package com.twisteddiary.accounts;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.web.filter.OncePerRequestFilter;

/** Short-lived process limits use the actual peer address, never a caller-supplied forwarding header. */
final class WriterFormFilter extends OncePerRequestFilter {
    private record Bucket(long minute, int attempts) {}
    private final Map<String, Bucket> attempts = new HashMap<>();
    private synchronized boolean permit(String peer, boolean registration) {
        long minute = System.currentTimeMillis() / 60_000;
        attempts.values().removeIf(bucket -> bucket.minute != minute);
        String key = peer + (registration ? ":register" : ":login");
        Bucket before = attempts.get(key);
        if (before == null && attempts.size() >= 4096 || before != null && before.attempts >= (registration ? 5 : 10)) return false;
        attempts.put(key, new Bucket(minute, before == null ? 1 : before.attempts + 1)); return true;
    }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        String path = request.getRequestURI();
        if ("POST".equals(request.getMethod()) && (path.equals("/auth/login") || path.equals("/auth/register"))) {
            boolean registration = path.endsWith("register");
            if (!permit(request.getRemoteAddr(), registration)) {
                response.setHeader("Retry-After", "60"); AccountResponses.failure(response, 429, "RATE_LIMITED"); return;
            }
            Set<String> allowed = registration ? Set.of("username", "password", "confirmation", "displayName") : Set.of("username", "password");
            if (request.getContentLengthLong() > 8192 || request.getQueryString() != null) {
                AccountResponses.failure(response, registration ? 400 : 401, registration ? "INVALID_ACCOUNT" : "SIGN_IN_FAILED"); return;
            }
            String password = request.getParameter("password");
            boolean invalid = request.getContentLengthLong() > 8192 || request.getContentType() == null
                    || !request.getContentType().startsWith("application/x-www-form-urlencoded")
                    || !allowed.containsAll(request.getParameterMap().keySet())
                    || request.getParameterMap().values().stream().anyMatch(values -> values.length != 1)
                    || request.getParameterMap().values().stream().anyMatch(values -> values[0].length() > 1024)
                    || password == null || password.codePointCount(0, password.length()) > 128;
            if (invalid) { AccountResponses.failure(response, registration ? 400 : 401, registration ? "INVALID_ACCOUNT" : "SIGN_IN_FAILED"); return; }
            if (WriterSessions.account(request) != null) { AccountResponses.failure(response, 409, "ALREADY_SIGNED_IN"); return; }
        }
        chain.doFilter(request, response);
    }
}

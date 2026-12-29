package com.twisteddiary.access;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.time.Clock;
import java.util.Collections;
import org.springframework.web.filter.OncePerRequestFilter;

public final class OriginAndRateFilter extends OncePerRequestFilter {
    private final ActionRateLimiter login = new ActionRateLimiter(Clock.systemUTC(), 5);
    private final ActionRateLimiter processing = new ActionRateLimiter(Clock.systemUTC(), 120);
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        if (request.getMethod().equals("POST")) {
            var origins = Collections.list(request.getHeaders("Origin"));
            if (origins.size() > 1 || origins.size() == 1 && !sameOrigin(request, origins.getFirst())
                    || "cross-site".equals(request.getHeader("Sec-Fetch-Site"))) {
                SecurityResponses.error(request, response, 403, "ORIGIN_DENIED"); return;
            }
            boolean allowed = request.getRequestURI().equals("/session/login") ? login.permit()
                    : !request.getRequestURI().startsWith("/api/v1/") || processing.permit();
            if (!allowed) { response.setHeader("Retry-After", "60"); SecurityResponses.error(request, response, 429, "RATE_LIMITED"); return; }
        }
        chain.doFilter(request, response);
    }
    private static boolean sameOrigin(HttpServletRequest request, String origin) {
        try {
            URI value = URI.create(origin);
            int port = value.getPort() < 0 ? ("https".equals(value.getScheme()) ? 443 : 80) : value.getPort();
            return value.getUserInfo() == null && value.getRawQuery() == null && value.getRawFragment() == null
                    && (value.getRawPath() == null || value.getRawPath().isEmpty())
                    && request.getScheme().equals(value.getScheme()) && request.getServerName().equalsIgnoreCase(value.getHost())
                    && request.getServerPort() == port;
        } catch (IllegalArgumentException ignored) { return false; }
    }
}

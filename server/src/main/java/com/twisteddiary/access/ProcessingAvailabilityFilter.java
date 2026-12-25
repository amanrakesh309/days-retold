package com.twisteddiary.access;

import com.twisteddiary.config.RuntimeMode;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.web.filter.OncePerRequestFilter;

/** Runs after access/CSRF; unimplemented writes never parse their bodies. */
final class ProcessingAvailabilityFilter extends OncePerRequestFilter {
    private final RuntimeMode runtime;
    private final PaidProcessing paid;
    ProcessingAvailabilityFilter(RuntimeMode runtime, PaidProcessing paid) { this.runtime = runtime; this.paid=paid; }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        if (!Set.of("GET", "HEAD", "OPTIONS").contains(request.getMethod()) && !request.getRequestURI().startsWith("/session/")) {
            boolean implemented = request.getMethod().equals("POST")
                    && (runtime.profile().equals("sarvam") ? paid.configured()
                        && Set.of("/api/v1/stories", "/api/v1/transcriptions", "/api/v1/translations", "/api/v1/narrations").contains(request.getRequestURI())
                    : Set.of("/api/v1/stories", "/api/v1/transcriptions", "/api/v1/translations").contains(request.getRequestURI()));
            if (!implemented) { SecurityResponses.error(request, response, 503, "OPERATIONS_DISABLED"); return; }
        }
        chain.doFilter(request, response);
    }
}

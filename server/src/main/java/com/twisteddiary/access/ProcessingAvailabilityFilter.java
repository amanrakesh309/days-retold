package com.twisteddiary.access;

import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.budget.Service;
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
            Service requested=switch(request.getRequestURI()) {
                case "/api/v1/stories"->Service.STORY;case "/api/v1/transcriptions"->Service.TRANSCRIPTION;
                case "/api/v1/translations"->Service.TRANSLATION;case "/api/v1/narrations"->Service.NARRATION;default->null;
            };
            boolean implemented = request.getMethod().equals("POST")
                    && (runtime.profile().equals("sarvam") ? requested!=null && paid.supports(requested)
                    : Set.of("/api/v1/stories", "/api/v1/transcriptions", "/api/v1/translations").contains(request.getRequestURI()));
            if (!implemented) { SecurityResponses.error(request, response, 503, "OPERATIONS_DISABLED"); return; }
        }
        chain.doFilter(request, response);
    }
}

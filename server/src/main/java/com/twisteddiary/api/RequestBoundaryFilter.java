package com.twisteddiary.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.core.annotation.Order;
import org.springframework.core.Ordered;
import org.springframework.web.filter.OncePerRequestFilter;

/** Content-free response metadata, including failures returned by Spring Security. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public final class RequestBoundaryFilter extends OncePerRequestFilter {
    public static final String OPERATION_ID = "twistedDiary.operationId";
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        request.setAttribute(OPERATION_ID, UUID.randomUUID().toString());
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        if (request.getRequestURI().startsWith("/api") || request.getRequestURI().startsWith("/session/") || request.getRequestURI().startsWith("/auth/") || request.getRequestURI().equals("/error")) {
            response.setHeader("Cache-Control", "no-store");
        }
        chain.doFilter(request, response);
    }

    public static String operationId(HttpServletRequest request) {
        Object value = request.getAttribute(OPERATION_ID);
        return value instanceof String id ? id : UUID.randomUUID().toString();
    }
}

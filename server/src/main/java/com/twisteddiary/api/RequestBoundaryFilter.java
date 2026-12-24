package com.twisteddiary.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/** P0 is read-only. Stop writes before parsing payloads or creating provider clients. */
@Component
public final class RequestBoundaryFilter extends OncePerRequestFilter {
    public static final String OPERATION_ID = "twistedDiary.operationId";
    private final JsonMapper mapper;

    public RequestBoundaryFilter(JsonMapper mapper) { this.mapper = mapper; }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        request.setAttribute(OPERATION_ID, UUID.randomUUID().toString());
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("Referrer-Policy", "no-referrer");
        if (request.getRequestURI().startsWith("/api") || request.getRequestURI().equals("/error")) {
            response.setHeader("Cache-Control", "no-store");
        }
        if (!request.getMethod().equals("GET") && !request.getMethod().equals("HEAD") && !request.getMethod().equals("OPTIONS")) {
            response.setStatus(503);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Cache-Control", "no-store");
            mapper.writeValue(response.getOutputStream(), new ApiError("OPERATIONS_DISABLED",
                    "New processing is unavailable. The fictional sample remains available.", false,
                    operationId(request)));
            return;
        }
        chain.doFilter(request, response);
    }

    public static String operationId(HttpServletRequest request) {
        Object value = request.getAttribute(OPERATION_ID);
        return value instanceof String id ? id : UUID.randomUUID().toString();
    }
}

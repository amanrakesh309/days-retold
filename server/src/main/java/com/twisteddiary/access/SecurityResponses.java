package com.twisteddiary.access;

import com.twisteddiary.api.ApiError;
import com.twisteddiary.api.RequestBoundaryFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import tools.jackson.databind.json.JsonMapper;

final class SecurityResponses {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private SecurityResponses() {}
    static void error(HttpServletRequest request, HttpServletResponse response, int status, String code) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("X-Operation-Id", RequestBoundaryFilter.operationId(request));
        JSON.writeValue(response.getOutputStream(), new ApiError(code,
                status == 401 ? "The operator session is unavailable. Refresh and review this action."
                : "This action is unavailable. Refresh and review before trying again.", false,
                RequestBoundaryFilter.operationId(request)));
    }
    static void session(HttpServletResponse response, boolean authenticated) throws IOException {
        response.setContentType("application/json");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"authenticated\":" + authenticated + "}");
    }
}

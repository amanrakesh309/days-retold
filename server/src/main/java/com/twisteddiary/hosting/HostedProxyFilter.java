package com.twisteddiary.hosting;

import com.twisteddiary.api.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.Enumeration;
import java.util.Set;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.ForwardedHeaderFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/** Optional hosted ingress boundary. Ordinary mock/local installations do not register it. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 5)
@ConditionalOnProperty(name = "twisted-diary.hosting.enabled", havingValue = "true")
public final class HostedProxyFilter extends OncePerRequestFilter {
    public static final String SECRET_HEADER = "X-Days-Retold-Proxy";
    private static final Set<String> REMOVED = Set.of("forwarded", "x-forwarded-host", "x-forwarded-proto",
            "x-forwarded-port", "x-forwarded-for", "x-forwarded-prefix", "x-forwarded-ssl", "x-days-retold-proxy");
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private final byte[] secret;
    private final String forwarded;
    private final ForwardedHeaderFilter forwarding = new ForwardedHeaderFilter(true);

    public HostedProxyFilter(Environment environment) {
        String value = environment.getProperty("twisted-diary.hosting.proxy-secret", "");
        String origin = environment.getProperty("twisted-diary.hosting.public-origin", "");
        try {
            URI uri = URI.create(origin);
            if (!value.matches("[0-9a-f]{64}") || !"https".equals(uri.getScheme()) || uri.getHost() == null
                    || !uri.getHost().matches("(?i)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}")
                    || uri.getHost().endsWith(".localhost") || uri.getUserInfo() != null || uri.getPort() != -1
                    || uri.getRawQuery() != null || uri.getRawFragment() != null || !"".equals(uri.getRawPath())) {
                throw new IllegalArgumentException();
            }
            if (!"none".equals(environment.getProperty("server.request.header.forwarded.strategy", "none"))
                    || !"none".equals(environment.getProperty("server.forward-headers-strategy", "none"))) {
                throw new IllegalArgumentException();
            }
            secret = value.getBytes(StandardCharsets.US_ASCII);
            forwarded = "proto=https;host=\"" + uri.getHost().toLowerCase(java.util.Locale.ROOT) + "\"";
        } catch (IllegalArgumentException error) {
            throw new IllegalStateException("Hosted proxy configuration is incomplete or invalid.");
        }
    }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        // A host's health probe needs no session, forwarding headers or shared secret.
        if ((request.getMethod().equals("GET") || request.getMethod().equals("HEAD"))
                && request.getRequestURI().equals("/api/v1/health")) {
            chain.doFilter(request, response); return;
        }
        var values = Collections.list(request.getHeaders(SECRET_HEADER));
        if (values.size() != 1 || !MessageDigest.isEqual(secret, values.getFirst().getBytes(StandardCharsets.UTF_8))) {
            response.setStatus(403);
            response.setContentType("application/json");
            response.setHeader("Cache-Control", "no-store");
            response.setHeader("X-Content-Type-Options", "nosniff");
            JSON.writeValue(response.getOutputStream(), new ApiError("ORIGIN_DENIED",
                    "This application is available through its public address.", false, UUID.randomUUID().toString()));
            return;
        }
        // The fixed deployment origin, rather than visitor-supplied proxy headers, owns URL reconstruction.
        HttpServletRequest normalized = new HttpServletRequestWrapper(request) {
            @Override public String getHeader(String name) {
                if (name.equalsIgnoreCase("Forwarded")) return forwarded;
                return REMOVED.contains(name.toLowerCase(java.util.Locale.ROOT)) ? null : super.getHeader(name);
            }
            @Override public Enumeration<String> getHeaders(String name) {
                String value = getHeader(name);
                if (name.equalsIgnoreCase("Forwarded")) return Collections.enumeration(java.util.List.of(value));
                return REMOVED.contains(name.toLowerCase(java.util.Locale.ROOT))
                        ? Collections.emptyEnumeration() : super.getHeaders(name);
            }
            @Override public Enumeration<String> getHeaderNames() {
                var names = Collections.list(super.getHeaderNames());
                names.removeIf(name -> REMOVED.contains(name.toLowerCase(java.util.Locale.ROOT)));
                names.add("Forwarded");
                return Collections.enumeration(names);
            }
        };
        forwarding.doFilter(normalized, response, chain);
    }
}

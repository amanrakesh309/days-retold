package com.twisteddiary.hosting;

import static org.junit.jupiter.api.Assertions.*;

import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import jakarta.servlet.http.HttpServletRequest;

class HostedProxyFilterTest {
    private static final String SECRET = "a".repeat(64);
    private static MockEnvironment environment() {
        return new MockEnvironment().withProperty("twisted-diary.hosting.proxy-secret", SECRET)
                .withProperty("twisted-diary.hosting.public-origin", "https://days-retold.example")
                .withProperty("server.forward-headers-strategy", "none");
    }

    @Test void requiresCompleteConfigurationWithoutDisclosingValues() {
        for (var env : new MockEnvironment[]{new MockEnvironment(), environment().withProperty("twisted-diary.hosting.proxy-secret", "short"),
                environment().withProperty("twisted-diary.hosting.public-origin", "http://days-retold.example"),
                environment().withProperty("twisted-diary.hosting.public-origin", "https://days-retold.example/path"),
                environment().withProperty("twisted-diary.hosting.public-origin", "https://user@days-retold.example"),
                environment().withProperty("twisted-diary.hosting.public-origin", "https://days-retold.example?credential=fictional"),
                environment().withProperty("server.forward-headers-strategy", "framework"),
                environment().withProperty("server.request.header.forwarded.strategy", "framework")}) {
            var error = assertThrows(IllegalStateException.class, () -> new HostedProxyFilter(env));
            assertEquals("Hosted proxy configuration is incomplete or invalid.", error.getMessage());
        }
    }

    @Test void rejectsMissingIncorrectAndDuplicateSecretsBeforeApplication() throws Exception {
        for (int variant = 0; variant < 3; variant++) {
            var request = new MockHttpServletRequest("POST", "/auth/register");
            if (variant > 0) request.addHeader(HostedProxyFilter.SECRET_HEADER, variant == 1 ? "b".repeat(64) : SECRET);
            if (variant == 2) request.addHeader(HostedProxyFilter.SECRET_HEADER, SECRET);
            var response = new MockHttpServletResponse(); var called = new AtomicBoolean();
            new HostedProxyFilter(environment()).doFilter(request, response, (req, res) -> called.set(true));
            assertFalse(called.get()); assertEquals(403, response.getStatus());
            assertEquals("application/json", response.getContentType()); assertEquals("no-store", response.getHeader("Cache-Control"));
            assertTrue(response.getContentAsString().contains("ORIGIN_DENIED"));
            assertFalse(response.getContentAsString().contains(SECRET));
        }
    }

    @Test void reconstructsOnlyConfiguredOriginAndRemovesUntrustedHeaders() throws Exception {
        var request = new MockHttpServletRequest("POST", "/auth/login");
        request.setServerName("backend.example"); request.setServerPort(8080);
        request.setRemoteAddr("127.0.0.9");
        request.addHeader(HostedProxyFilter.SECRET_HEADER, SECRET);
        request.addHeader("Forwarded", "for=192.0.2.1;proto=http;host=attacker.example");
        request.addHeader("X-Forwarded-Host", "attacker.example"); request.addHeader("X-Forwarded-For", "192.0.2.2");
        request.addHeader("X-Forwarded-Prefix", "/attacker"); request.addHeader("X-Ordinary", "kept");
        var called = new AtomicBoolean();
        new HostedProxyFilter(environment()).doFilter(request, new MockHttpServletResponse(), (req, res) -> {
            var actual = (HttpServletRequest) req;
            assertEquals("https", actual.getScheme()); assertTrue(actual.isSecure());
            assertEquals("days-retold.example", actual.getServerName()); assertEquals(443, actual.getServerPort());
            assertEquals("https://days-retold.example/auth/login", actual.getRequestURL().toString());
            assertEquals("127.0.0.9", actual.getRemoteAddr()); assertEquals("kept", actual.getHeader("X-Ordinary"));
            assertNull(actual.getHeader(HostedProxyFilter.SECRET_HEADER)); assertNull(actual.getHeader("X-Forwarded-For"));
            called.set(true);
        });
        assertTrue(called.get());
    }

    @Test void exposesOnlyReadOnlyHealthProbeWithoutSecret() throws Exception {
        for (String method : new String[]{"GET", "HEAD", "POST"}) {
            var called = new AtomicBoolean(); var response = new MockHttpServletResponse();
            new HostedProxyFilter(environment()).doFilter(new MockHttpServletRequest(method, "/api/v1/health"), response,
                    (req, res) -> called.set(true));
            assertEquals(!method.equals("POST"), called.get());
        }
        var response = new MockHttpServletResponse();
        new HostedProxyFilter(environment()).doFilter(new MockHttpServletRequest("GET", "/api/v1/health/other"), response,
                (req, res) -> fail("Only the exact health route can bypass ingress authentication."));
        assertEquals(403, response.getStatus());
    }
}

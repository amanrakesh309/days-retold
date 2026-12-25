package com.twisteddiary.providers.sarvam;

import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import java.net.URI;
import java.time.Duration;
import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.DefaultSchemePortResolver;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.client5.http.impl.routing.DefaultRoutePlanner;
import org.apache.hc.core5.util.Timeout;
import org.springframework.http.MediaType;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

/** Bounded direct transport for fixed adapter paths. Never logs, redirects or retries. */
final class SarvamTransport {
    private final RestClient client;
    private final long timeoutNanos;
    SarvamTransport(URI endpoint, String credential, Duration timeout) {
        SarvamRehearsal.validateEndpoint(endpoint);
        SarvamRehearsal.validateCredential(credential);
        if (timeout == null || timeout.isZero() || timeout.isNegative() || timeout.compareTo(Duration.ofSeconds(90)) > 0)
            throw new IllegalArgumentException("The rehearsal timeout is outside the bounded range.");
        timeoutNanos = timeout.toNanos();
        var connections = PoolingHttpClientConnectionManagerBuilder.create().setDefaultConnectionConfig(
                ConnectionConfig.custom().setConnectTimeout(Timeout.ofSeconds(3))
                        .setSocketTimeout(Timeout.ofMilliseconds(timeout.toMillis())).build()).build();
        var http = HttpClients.custom().setConnectionManager(connections)
                .setRoutePlanner(new DefaultRoutePlanner(DefaultSchemePortResolver.INSTANCE))
                .disableAutomaticRetries().disableRedirectHandling().disableCookieManagement()
                .disableAuthCaching().disableContentCompression()
                .setConnectionReuseStrategy((request, response, context) -> false)
                .setDefaultRequestConfig(RequestConfig.custom().setAuthenticationEnabled(false)
                        .setRedirectsEnabled(false).setExpectContinueEnabled(false)
                        .setConnectionRequestTimeout(Timeout.ofSeconds(3))
                        .setResponseTimeout(Timeout.ofMilliseconds(timeout.toMillis())).build()).build();
        var factory = new HttpComponentsClientHttpRequestFactory(http);
        factory.setReadTimeout(timeout);
        client = RestClient.builder().requestFactory(factory).baseUrl(endpoint.toString())
                .defaultHeader("api-subscription-key", credential).build();
    }
    JsonNode post(String path, byte[] body, String contentType, int maxBytes) {
        long started = System.nanoTime();
        try {
            byte[] result = client.post().uri(path).contentType(MediaType.parseMediaType(contentType))
                    .accept(MediaType.APPLICATION_JSON).body(body).exchange((request, response) -> {
                        int status = response.getStatusCode().value();
                        if (status != 200) throw switch (status) {
                            case 402 -> new ProviderFailure(503, "PROVIDER_QUOTA_EXHAUSTED", false);
                            case 401, 403, 422 -> new ProviderFailure(503, "PROVIDER_ACCESS_UNAVAILABLE", false);
                            case 408, 504 -> new ProviderFailure(504, "PROVIDER_TIMEOUT", true);
                            case 429, 500, 502, 503 -> new ProviderFailure(503, "PROVIDER_UNAVAILABLE", true);
                            default -> invalid();
                        };
                        MediaType returnedType = response.getHeaders().getContentType();
                        if (returnedType == null || !"application".equalsIgnoreCase(returnedType.getType())
                                || !"json".equalsIgnoreCase(returnedType.getSubtype())) throw invalid();
                        if (response.getHeaders().getContentLength() > maxBytes) throw invalid();
                        byte[] bytes = response.getBody().readNBytes(maxBytes + 1);
                        if (bytes.length == 0 || bytes.length > maxBytes) throw invalid();
                        return bytes;
                    });
            try {
                JsonNode json = new StoryPayloadValidator().json(result, true);
                if (json == null || !json.isObject()) throw invalid();
                // Classic socket I/O may finish after interruption. Do not complete a cancelled debit.
                if (Thread.currentThread().isInterrupted()) throw new ProviderFailure(503, "PROVIDER_UNAVAILABLE", true);
                return json;
            } catch (StoryFailure ignored) { throw invalid(); }
        } catch (ProviderFailure failure) { throw failure; }
        catch (RuntimeException exception) {
            boolean timeout = System.nanoTime() - started >= timeoutNanos;
            for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
                if (cause instanceof java.net.http.HttpTimeoutException || cause instanceof java.net.SocketTimeoutException) timeout = true;
            }
            throw new ProviderFailure(timeout ? 504 : 503, timeout ? "PROVIDER_TIMEOUT" : "PROVIDER_UNAVAILABLE", true);
        }
    }
    static ProviderFailure invalid() { return new ProviderFailure(502, "INVALID_PROVIDER_RESPONSE", true); }
}

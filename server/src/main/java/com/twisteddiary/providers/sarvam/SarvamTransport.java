package com.twisteddiary.providers.sarvam;

import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.live.LiveSessionFailure;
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
        this(rehearsalTarget(endpoint, credential), timeout);
    }
    private static final class Target {
        final URI endpoint; final String credential;
        Target(URI endpoint, String credential) { this.endpoint=endpoint; this.credential=credential; }
    }
    private static Target rehearsalTarget(URI endpoint, String credential) {
        SarvamRehearsal.validateEndpoint(endpoint);
        SarvamRehearsal.validateCredential(credential);
        return new Target(endpoint, credential);
    }
    static SarvamTransport authorised(LiveSession session, String credential, Duration timeout) {
        session.requireActive();
        if (credential == null || credential.isBlank() || credential.length() > 4096
                || credential.chars().anyMatch(c -> c <= 32 || c > 126) || credential.startsWith("PLACEHOLDER"))
            throw new LiveSessionFailure("LIVE_KEY_NOT_CONFIGURED");
        return new SarvamTransport(new Target(URI.create("https://api.sarvam.ai"), credential), timeout);
    }
    private SarvamTransport(Target target, Duration timeout) {
        URI endpoint = target.endpoint; String credential = target.credential;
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
                        if (status != 200) {
                            var providerCode=ProviderFailure.ProviderCode.UNKNOWN;
                            try {
                                MediaType type=response.getHeaders().getContentType();
                                if (type!=null && "application".equalsIgnoreCase(type.getType()) && "json".equalsIgnoreCase(type.getSubtype()))
                                    providerCode=SarvamFailureClassifier.code(response.getBody().readNBytes(SarvamFailureClassifier.MAX_ERROR_BYTES+1));
                            } catch (Exception ignored) { /* Preserve HTTP status even if its optional error body is unreadable. */ }
                            throw SarvamFailureClassifier.http(status,providerCode);
                        }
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
            throw SarvamFailureClassifier.network(exception,System.nanoTime()-started>=timeoutNanos);
        }
    }
    static ProviderFailure invalid() { return new ProviderFailure(502, "INVALID_PROVIDER_RESPONSE", true); }
}

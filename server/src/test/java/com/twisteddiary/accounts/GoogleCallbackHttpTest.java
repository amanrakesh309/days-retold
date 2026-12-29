package com.twisteddiary.accounts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

/** Full Spring authorization-code callback against fictional loopback token/JWKS endpoints. */
@SpringBootTest(properties = "spring.profiles.active=mock")
@AutoConfigureMockMvc
@Import(GoogleCallbackHttpTest.StubConfiguration.class)
class GoogleCallbackHttpTest {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final Stub STUB = new Stub();
    private static final Path DATABASE = Path.of(System.getProperty("java.io.tmpdir"), "fictional-google-accounts-" + UUID.randomUUID(), "accounts");
    @Autowired MockMvc mvc;
    @DynamicPropertySource static void config(DynamicPropertyRegistry properties) { properties.add("twisted-diary.accounts.database-base", () -> DATABASE.toString()); }
    @BeforeEach void reset() { STUB.mode = "valid"; STUB.subject = "fictional-google-writer"; STUB.tokenCalls.set(0); }
    @AfterAll static void close() { STUB.server.stop(0); }
    @TestConfiguration(proxyBeanMethods = false) static class StubConfiguration {
        @Bean @Primary GoogleSignIn fictionalGoogle() {
            return new GoogleSignIn(ClientRegistration.withRegistrationId("google").clientId("fictional-client")
                    .clientSecret("fictional-secret").clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                    .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE).scope("openid", "profile")
                    .authorizationUri(STUB.base + "/authorize").tokenUri(STUB.base + "/token")
                    .jwkSetUri(STUB.base + "/jwks").issuerUri(STUB.base).userNameAttributeName("sub")
                    .redirectUri("http://localhost/login/oauth2/code/google").build());
        }
    }
    private record Flow(MockHttpSession session, Map<String, String> parameters) {}
    private Flow begin() throws Exception {
        var result = mvc.perform(get("/oauth2/authorization/google")).andExpect(status().is3xxRedirection()).andReturn();
        var parameters = parameters(URI.create(result.getResponse().getRedirectedUrl()).getRawQuery());
        assertThat(parameters).containsEntry("redirect_uri", "http://localhost/login/oauth2/code/google")
                .containsEntry("code_challenge_method", "S256");
        assertThat(parameters.get("state")).isNotBlank(); assertThat(parameters.get("nonce")).isNotBlank();
        STUB.nonce = parameters.get("nonce");
        return new Flow((MockHttpSession) result.getRequest().getSession(false), parameters);
    }
    private MvcResult callback(Flow flow, String state) throws Exception {
        return mvc.perform(get("/login/oauth2/code/google").session(flow.session).param("code", "fictional-one-use-code")
                .param("state", state).with(request -> { request.setRequestedSessionId(flow.session.getId()); request.setRequestedSessionIdValid(true); return request; }))
                .andExpect(status().is3xxRedirection()).andReturn();
    }
    private String account(Flow flow) throws Exception {
        var result = mvc.perform(get("/auth/session").session(flow.session))
                .andExpect(jsonPath("$.authenticated").value(true)).andExpect(jsonPath("$.account.provider").value("google")).andReturn();
        String body = result.getResponse().getContentAsString();
        assertThat(body).doesNotContain("fictional-access-token", "id_token", "fictional-secret", STUB.subject, "shared@fictional.invalid");
        return JSON.readTree(body).get("account").get("id").stringValue();
    }
    @Test void aValidGoogleCallbackCreatesAStableWriterWithoutOperatorAccessOrStoredTokens() throws Exception {
        var first = begin(); String oldId = first.session.getId();
        assertThat(callback(first, first.parameters.get("state")).getResponse().getRedirectedUrl()).isEqualTo("/home");
        assertThat(first.session.getId()).isNotEqualTo(oldId);
        String id = account(first);
        mvc.perform(get("/api/v1/capabilities").session(first.session)).andExpect(jsonPath("$.access.authenticated").value(false));
        var context = (org.springframework.security.core.context.SecurityContext) first.session.getAttribute(WriterSessions.CONTEXT_KEY);
        assertThat(context.getAuthentication().getPrincipal()).isInstanceOf(WriterPrincipal.class);
        assertThat(((WriterPrincipal) context.getAuthentication().getPrincipal()).getPassword()).isNull();
        var second = begin(); callback(second, second.parameters.get("state")); assertThat(account(second)).isEqualTo(id);
    }
    @Test void wrongOrReplayedStateCannotAuthenticateOrCallTheTokenEndpoint() throws Exception {
        var flow = begin();
        assertThat(callback(flow, "fictional-wrong-state").getResponse().getRedirectedUrl()).isEqualTo("/login?error=google");
        assertThat(STUB.tokenCalls).hasValue(0);
        mvc.perform(get("/auth/session").session(flow.session)).andExpect(jsonPath("$.authenticated").value(false));
        var valid = begin(); callback(valid, valid.parameters.get("state"));
        int used = STUB.tokenCalls.get(); callback(valid, valid.parameters.get("state")); assertThat(STUB.tokenCalls).hasValue(used);
    }
    @Test void invalidNonceAudienceIssuerExpiryAndSignatureFailClosed() throws Exception {
        for (String mode : new String[]{"nonce", "audience", "issuer", "expired", "signature"}) {
            STUB.mode = mode; var flow = begin();
            assertThat(callback(flow, flow.parameters.get("state")).getResponse().getRedirectedUrl()).as(mode).isEqualTo("/login?error=google");
            mvc.perform(get("/auth/session").session(flow.session)).andExpect(jsonPath("$.authenticated").value(false));
        }
    }
    @Test void matchingEmailDoesNotLinkDifferentGoogleSubjects() throws Exception {
        var first = begin(); callback(first, first.parameters.get("state")); String firstId = account(first);
        STUB.subject = "fictional-different-google-writer";
        var second = begin(); callback(second, second.parameters.get("state")); assertThat(account(second)).isNotEqualTo(firstId);
    }
    private static Map<String, String> parameters(String encoded) {
        Map<String, String> values = new HashMap<>();
        for (String part : encoded.split("&")) { String[] pair = part.split("=", 2); values.put(URLDecoder.decode(pair[0], StandardCharsets.UTF_8), URLDecoder.decode(pair.length == 2 ? pair[1] : "", StandardCharsets.UTF_8)); }
        return values;
    }
    private static final class Stub {
        final HttpServer server; final String base; final RSAKey key; final RSAKey otherKey;
        final AtomicInteger tokenCalls = new AtomicInteger();
        volatile String nonce; volatile String mode = "valid"; volatile String subject = "fictional-google-writer";
        Stub() {
            try {
                key = new RSAKeyGenerator(2048).keyID("fictional-key").generate(); otherKey = new RSAKeyGenerator(2048).generate();
                server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0); base = "http://127.0.0.1:" + server.getAddress().getPort();
                server.createContext("/jwks", exchange -> {
                    byte[] bytes = new JWKSet(key.toPublicJWK()).toString().getBytes(StandardCharsets.UTF_8);
                    exchange.getResponseHeaders().set("Content-Type", "application/json"); exchange.sendResponseHeaders(200, bytes.length); exchange.getResponseBody().write(bytes); exchange.close();
                });
                server.createContext("/token", exchange -> {
                    try {
                        tokenCalls.incrementAndGet();
                        var form = parameters(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                        assertThat(form).containsEntry("grant_type", "authorization_code").containsEntry("code", "fictional-one-use-code")
                                .containsEntry("redirect_uri", "http://localhost/login/oauth2/code/google");
                        assertThat(form.get("code_verifier")).isNotBlank();
                        Instant now = Instant.now();
                        var claims = new JWTClaimsSet.Builder().issuer(mode.equals("issuer") ? "https://fictional-wrong-issuer.invalid" : base)
                                .subject(subject).audience(mode.equals("audience") ? "fictional-wrong-client" : "fictional-client")
                                .issueTime(Date.from(now.minusSeconds(mode.equals("expired") ? 7200 : 5)))
                                .expirationTime(Date.from(now.plusSeconds(mode.equals("expired") ? -3600 : 300)))
                                .claim("nonce", mode.equals("nonce") ? "fictional-wrong-nonce" : nonce)
                                .claim("name", "Fictional Google Writer").claim("email", "shared@fictional.invalid").build();
                        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("fictional-key").build(), claims);
                        jwt.sign(new RSASSASigner(mode.equals("signature") ? otherKey : key));
                        byte[] bytes = JSON.writeValueAsBytes(Map.of("access_token", "fictional-access-token", "token_type", "Bearer", "expires_in", 300, "id_token", jwt.serialize()));
                        exchange.getResponseHeaders().set("Content-Type", "application/json"); exchange.sendResponseHeaders(200, bytes.length); exchange.getResponseBody().write(bytes);
                    } catch (Exception | AssertionError error) { exchange.sendResponseHeaders(500, -1); }
                    finally { exchange.close(); }
                });
                server.start();
            } catch (Exception error) { throw new IllegalStateException("Fictional OAuth stub unavailable.", error); }
        }
    }
}

package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "spring.profiles.active=mock")
@AutoConfigureMockMvc
class WriterAccountHttpTest {
    @Autowired MockMvc mvc;
    private static final Path DATABASE = Path.of(System.getProperty("java.io.tmpdir"),
            "days-retold-fictional-accounts-" + UUID.randomUUID(), "accounts");
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final AtomicInteger ADDRESS = new AtomicInteger();
    private static final String PASSWORD = "A fictional account passphrase 2026!";
    private String remote;
    @BeforeEach void address() { remote = "192.0.2." + ADDRESS.incrementAndGet(); }

    @DynamicPropertySource static void accounts(DynamicPropertyRegistry properties) {
        properties.add("twisted-diary.accounts.database-base", () -> DATABASE.toString());
    }

    @Test void anonymousSessionExposesAvailabilityWithoutAnIdentityOrProviderSecrets() throws Exception {
        var result = mvc.perform(get("/auth/session"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.schemaVersion").value(1))
                .andExpect(jsonPath("$.authenticated").value(false))
                .andExpect(jsonPath("$.registrationAvailable").value(true))
                .andExpect(jsonPath("$.googleAvailable").value(false))
                .andExpect(jsonPath("$.csrfToken").isString())
                .andExpect(jsonPath("$.account").doesNotExist())
                .andReturn();
        assertThat(result.getResponse().getContentAsString())
                .doesNotContain("clientSecret", "passwordHash", "SARVAM_API_KEY");
    }

    private record Browser(MockHttpSession session, String token) {}
    private Browser browser() throws Exception {
        var response = mvc.perform(get("/auth/session")).andExpect(status().isOk()).andReturn();
        return new Browser((MockHttpSession) response.getRequest().getSession(false),
                JSON.readTree(response.getResponse().getContentAsString()).get("csrfToken").stringValue());
    }
    private MockHttpServletRequestBuilder in(Browser browser, MockHttpServletRequestBuilder request) {
        return request.contentType("application/x-www-form-urlencoded").session(browser.session).header("X-CSRF-TOKEN", browser.token).with(r -> {
            r.setRemoteAddr(remote); r.setRequestedSessionId(browser.session.getId());
            r.setRequestedSessionIdValid(true); return r;
        });
    }
    private String username() { return "writer_" + UUID.randomUUID().toString().substring(0, 8); }
    private Browser register(String username) throws Exception {
        var before = browser();
        mvc.perform(in(before, post("/auth/register").param("username", username)
                .param("displayName", "Fictional Writer").param("password", PASSWORD).param("confirmation", PASSWORD)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.authenticated").value(true));
        var response = mvc.perform(get("/auth/session").session(before.session)).andExpect(status().isOk()).andReturn();
        return new Browser(before.session, JSON.readTree(response.getResponse().getContentAsString()).get("csrfToken").stringValue());
    }

    @Test void registrationCreatesAWriterSessionAndRotatesTheSessionAndCsrfToken() throws Exception {
        var before = browser(); String oldId = before.session.getId();
        var registered = mvc.perform(in(before, post("/auth/register").param("username", username())
                .param("displayName", "Fictional Writer").param("password", PASSWORD).param("confirmation", PASSWORD)))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.authenticated").value(true)).andReturn();
        assertThat(before.session.getId()).isNotEqualTo(oldId);
        assertThat(registered.getResponse().getContentAsString()).doesNotContain(PASSWORD, "passwordHash");
        var current = mvc.perform(get("/auth/session").session(before.session))
                .andExpect(jsonPath("$.account.displayName").value("Fictional Writer"))
                .andExpect(jsonPath("$.account.id").isString()).andReturn();
        assertThat(JSON.readTree(current.getResponse().getContentAsString()).get("csrfToken").stringValue()).isNotEqualTo(before.token);
        mvc.perform(get("/api/v1/capabilities").session(before.session))
                .andExpect(jsonPath("$.access.authenticated").value(false));
    }

    @Test void aNewBrowserCanSignInToTheRegisteredAccountAfterLogout() throws Exception {
        String name = username(); var registered = register(name);
        String accountId = JSON.readTree(mvc.perform(get("/auth/session").session(registered.session)).andReturn()
                .getResponse().getContentAsString()).get("account").get("id").stringValue();
        mvc.perform(in(registered, post("/auth/logout"))).andExpect(status().isOk());
        assertThat(registered.session.isInvalid()).isTrue();
        var fresh = browser();
        mvc.perform(in(fresh, post("/auth/login").param("username", name.toUpperCase(java.util.Locale.ROOT)).param("password", PASSWORD)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(get("/auth/session").session(fresh.session))
                .andExpect(jsonPath("$.authenticated").value(true)).andExpect(jsonPath("$.account.id").value(accountId));
    }

    @Test void incorrectAndUnknownCredentialsReturnTheSameSafeFailure() throws Exception {
        String name = username(); register(name);
        var first = browser();
        String wrong = mvc.perform(in(first, post("/auth/login").param("username", name).param("password", "A fictional incorrect passphrase")))
                .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("Location")).andReturn()
                .getResponse().getContentAsString();
        var second = browser();
        String missing = mvc.perform(in(second, post("/auth/login").param("username", username()).param("password", "A fictional incorrect passphrase")))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertThat(wrong).isEqualTo(missing).doesNotContain(name, PASSWORD, "Hash");
    }

    @Test void duplicateNamesCannotReplaceAnExistingAccount() throws Exception {
        String name = username(); register(name); var duplicate = browser();
        mvc.perform(in(duplicate, post("/auth/register").param("username", name.toUpperCase(java.util.Locale.ROOT))
                .param("password", "A different fictional password!").param("confirmation", "A different fictional password!")))
                .andExpect(status().isConflict());
        var existing = browser();
        mvc.perform(in(existing, post("/auth/login").param("username", name).param("password", PASSWORD))).andExpect(status().isOk());
    }

    @Test void invalidAndMismatchedPasswordsCannotCreateAccounts() throws Exception {
        var weak = browser();
        mvc.perform(in(weak, post("/auth/register").param("username", username()).param("password", "short").param("confirmation", "short")))
                .andExpect(status().isBadRequest());
        var mismatch = browser();
        mvc.perform(in(mismatch, post("/auth/register").param("username", username()).param("password", PASSWORD).param("confirmation", "A different fictional password!")))
                .andExpect(status().isBadRequest());
        var roles = browser();
        mvc.perform(in(roles, post("/auth/register").param("username", username()).param("password", PASSWORD).param("confirmation", PASSWORD).param("role", "OPERATOR")))
                .andExpect(status().isBadRequest());
    }

    @Test void authenticationMutationsRejectMissingCsrfAndForeignOrigins() throws Exception {
        mvc.perform(post("/auth/register").param("username", username()).param("password", PASSWORD).param("confirmation", PASSWORD))
                .andExpect(status().isForbidden());
        var foreign = browser();
        mvc.perform(in(foreign, post("/auth/register").header("Origin", "https://fictional.invalid")
                .param("username", username()).param("password", PASSWORD).param("confirmation", PASSWORD)))
                .andExpect(status().isForbidden());
    }

    @Test void anExpiredWriterSessionCannotRemainAuthenticated() throws Exception {
        var current = register(username()); current.session.invalidate();
        mvc.perform(get("/auth/session")).andExpect(status().isOk()).andExpect(jsonPath("$.authenticated").value(false));
        mvc.perform(post("/auth/logout").header("X-CSRF-TOKEN", current.token)).andExpect(status().isForbidden());
    }

    @Test void repeatedFailedLoginsAreLimitedWithoutTrustingForwardedAddresses() throws Exception {
        var current = browser();
        for (int attempt = 0; attempt < 10; attempt++) {
            mvc.perform(in(current, post("/auth/login").header("X-Forwarded-For", "198.51.100." + attempt)
                    .param("username", "fictional_missing").param("password", PASSWORD))).andExpect(status().isUnauthorized());
        }
        mvc.perform(in(current, post("/auth/login").param("username", "fictional_missing").param("password", PASSWORD)))
                .andExpect(status().isTooManyRequests()).andExpect(header().string("Retry-After", "60"));
    }

    @Test void nativeFormsRejectDuplicateParametersAndOversizedPasswords() throws Exception {
        var current = browser();
        mvc.perform(in(current, post("/auth/register").param("username", username(), username())
                .param("password", PASSWORD).param("confirmation", PASSWORD))).andExpect(status().isBadRequest());
        mvc.perform(in(current, post("/auth/login").param("username", "fictional_missing").param("password", "a".repeat(10000))))
                .andExpect(status().isUnauthorized());
    }
}

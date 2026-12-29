package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.nio.file.Path;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(properties = "spring.profiles.active=sarvam")
@AutoConfigureMockMvc
class WriterOperatorIsolationTest {
    @Autowired MockMvc mvc;
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final String PASSWORD = "A fictional writer password for tests!";
    private static final String OPERATOR = "fictional-operator-only-password";
    private static final Path DATABASE = Path.of(System.getProperty("java.io.tmpdir"), "fictional-writer-isolation-" + UUID.randomUUID(), "accounts");
    @DynamicPropertySource static void config(DynamicPropertyRegistry properties) {
        properties.add("twisted-diary.accounts.database-base", () -> DATABASE.toString());
        properties.add("twisted-diary.operator.username", () -> "fictional_operator");
        properties.add("twisted-diary.operator.password-hash", () -> "{bcrypt}" + new BCryptPasswordEncoder(10).encode(OPERATOR));
    }
    private String token(MockHttpSession session) throws Exception {
        return JSON.readTree(mvc.perform(get("/auth/session").session(session)).andReturn().getResponse().getContentAsString()).get("csrfToken").stringValue();
    }
    private MockHttpSession writer() throws Exception {
        var result = mvc.perform(get("/auth/session")).andReturn();
        var session = (MockHttpSession) result.getRequest().getSession();
        mvc.perform(post("/auth/register").session(session).contentType("application/x-www-form-urlencoded")
                .header("X-CSRF-TOKEN", token(session)).param("username", "writer_" + UUID.randomUUID().toString().substring(0, 8))
                .param("password", PASSWORD).param("confirmation", PASSWORD)).andExpect(status().isCreated());
        return session;
    }
    private void operator(MockHttpSession session) throws Exception {
        mvc.perform(post("/session/login").session(session).header("X-CSRF-TOKEN", token(session))
                .param("username", "fictional_operator").param("password", OPERATOR)).andExpect(status().isOk());
    }
    @Test void operatorLogoutPreservesWriterButWriterLogoutClosesBoth() throws Exception {
        var session = writer(); operator(session);
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.access.authenticated").value(true));
        mvc.perform(post("/session/logout").session(session).header("X-CSRF-TOKEN", token(session))).andExpect(status().isOk());
        assertThat(session.isInvalid()).isFalse();
        mvc.perform(get("/auth/session").session(session)).andExpect(jsonPath("$.authenticated").value(true));
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.access.authenticated").value(false));
        operator(session);
        mvc.perform(post("/auth/logout").session(session).header("X-CSRF-TOKEN", token(session))).andExpect(status().isOk());
        assertThat(session.isInvalid()).isTrue();
    }
    @Test void nativeWriterLoginCannotInheritAnOperatorSession() throws Exception {
        var session = (MockHttpSession) mvc.perform(get("/auth/session")).andReturn().getRequest().getSession();
        operator(session);
        mvc.perform(post("/auth/register").session(session).contentType("application/x-www-form-urlencoded")
                .header("X-CSRF-TOKEN", token(session)).param("username", "fictional_operator")
                .param("password", PASSWORD).param("confirmation", PASSWORD)).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.access.authenticated").value(false));
        mvc.perform(post("/api/v1/stories").session(session).header("X-CSRF-TOKEN", token(session)))
                .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("Location"));
    }
    @Test void theWriterEndpointDoesNotFallBackToOperatorCredentials() throws Exception {
        var session = (MockHttpSession) mvc.perform(get("/auth/session")).andReturn().getRequest().getSession();
        mvc.perform(post("/auth/login").session(session).contentType("application/x-www-form-urlencoded")
                .header("X-CSRF-TOKEN", token(session)).param("username", "fictional_operator").param("password", OPERATOR))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/auth/session").session(session)).andExpect(jsonPath("$.authenticated").value(false));
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.access.authenticated").value(false));
    }
}

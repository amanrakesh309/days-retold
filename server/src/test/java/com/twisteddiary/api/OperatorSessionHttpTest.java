package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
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

@SpringBootTest(properties="spring.profiles.active=sarvam")
@AutoConfigureMockMvc
class OperatorSessionHttpTest {
    @Autowired MockMvc mvc;
    private static final JsonMapper JSON=JsonMapper.builder().build();
    @DynamicPropertySource static void operator(DynamicPropertyRegistry properties) {
        properties.add("twisted-diary.operator.username",()->"fictional-operator");
        properties.add("twisted-diary.operator.password-hash",()->"{bcrypt}"+new BCryptPasswordEncoder(10).encode("fictional-session-password"));
    }
    @Test void loginAndLogoutRotateTokensAndNeverEnablePaidWork() throws Exception {
        var first=mvc.perform(get("/api/v1/capabilities")).andExpect(jsonPath("$.access.operatorLoginAvailable").value(true)).andReturn();
        var session=(MockHttpSession)first.getRequest().getSession(false);
        String initial=JSON.readTree(first.getResponse().getContentAsString()).get("csrfToken").stringValue();
        String oldSessionId=session.getId();
        mvc.perform(post("/session/login").session(session).with(r->{r.setRequestedSessionId(session.getId());r.setRequestedSessionIdValid(true);return r;}).header("X-CSRF-TOKEN",initial)
                .param("username","fictional-operator").param("password","fictional-session-password"))
                .andExpect(status().isOk()).andExpect(content().json("{\"authenticated\":true}"))
                .andExpect(header().doesNotExist("Location"));
        assertThat(session.getId()).isNotEqualTo(oldSessionId);
        var caps=mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.access.authenticated").value(true))
                .andExpect(jsonPath("$.access.displayName").value("fictional-operator"))
                .andExpect(jsonPath("$.mode").value("restricted")).andExpect(jsonPath("$.allowedOperations").isEmpty()).andReturn();
        String fresh=JSON.readTree(caps.getResponse().getContentAsString()).get("csrfToken").stringValue();
        assertThat(fresh).isNotEqualTo(initial);
        mvc.perform(post("/api/v1/stories").session(session).header("X-CSRF-TOKEN",initial)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/stories").session(session).header("X-CSRF-TOKEN",fresh)
                .header("X-Expected-Mode","sarvam")).andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("OPERATIONS_DISABLED"));
        mvc.perform(post("/session/logout").session(session).header("X-CSRF-TOKEN",fresh))
                .andExpect(status().isOk()).andExpect(content().json("{\"authenticated\":false}"));
        assertThat(session.isInvalid()).isTrue();
        var loggedOut=mvc.perform(get("/api/v1/capabilities")).andExpect(jsonPath("$.access.authenticated").value(false)).andExpect(jsonPath("$.access.displayName").doesNotExist()).andReturn();
        assertThat(JSON.readTree(loggedOut.getResponse().getContentAsString()).get("csrfToken").stringValue()).isNotEqualTo(fresh);
    }
    @Test void expiredSessionCannotReuseItsTokenAndApiNeverRedirects() throws Exception {
        var first=mvc.perform(get("/api/v1/capabilities")).andReturn();
        String token=JSON.readTree(first.getResponse().getContentAsString()).get("csrfToken").stringValue();
        ((MockHttpSession)first.getRequest().getSession(false)).invalidate();
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").header("X-CSRF-TOKEN",token)
                .contentType("audio/wav").content("SYNTHETIC_EXPIRED_AUDIO"))
                .andExpect(status().isForbidden()).andExpect(header().doesNotExist("Location"))
                .andExpect(jsonPath("$.code").value("CSRF_REQUIRED"));
    }
}

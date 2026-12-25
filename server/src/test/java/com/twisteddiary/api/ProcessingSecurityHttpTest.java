package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Catches bypasses at the application boundary, without contacting any model. */
@SpringBootTest
@AutoConfigureMockMvc
class ProcessingSecurityHttpTest {
    @Autowired MockMvc mvc;

    @Test void publicCapabilitiesIssueATokenWithoutEnablingOperatorOrPaidWork() throws Exception {
        mvc.perform(get("/api/v1/capabilities"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.csrfToken").isNotEmpty())
                .andExpect(jsonPath("$.access.operatorLoginAvailable").value(false))
                .andExpect(jsonPath("$.access.authenticated").value(false));
        mvc.perform(get("/sample")).andExpect(status().isOk());
    }

    @Test void jsonAndWavCannotBypassCsrfEvenInMock() throws Exception {
        for (String path : new String[]{"stories", "translations", "transcriptions?mode=codemix", "narrations"}) {
            mvc.perform(post("/api/v1/" + path).contentType("audio/wav").content("SYNTHETIC_SECURITY_MARKER"))
                    .andExpect(status().isForbidden()).andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value("CSRF_REQUIRED"))
                    .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_SECURITY_MARKER"));
        }
    }

    @Test void crossOriginIsRejectedEvenWithAToken() throws Exception {
        mvc.perform(post("/api/v1/stories").with(csrf().asHeader()).header("Origin", "https://other.invalid")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORIGIN_DENIED"));
    }

    @Test void noGeneratedPasswordOrLoginRedirectIsAvailableByDefault() throws Exception {
        mvc.perform(post("/session/login").with(csrf().asHeader()).param("username", "fictional").param("password", "fictional"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(header().doesNotExist("Location"));
        mvc.perform(get("/session/unknown")).andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON));
    }
}

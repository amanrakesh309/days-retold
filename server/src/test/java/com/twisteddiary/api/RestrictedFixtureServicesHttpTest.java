package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"spring.profiles.active=sarvam", "SARVAM_API_KEY=fictional-not-a-key", "SARVAM_ENABLED=true"})
@AutoConfigureMockMvc
class RestrictedFixtureServicesHttpTest {
    @Autowired MockMvc mvc;
    @Test void restrictedServicesRejectBeforeParsingAndCannotExposePayloadsOrVoices() throws Exception {
        for (String route : new String[]{"transcriptions?mode=codemix", "translations", "narrations"}) {
            mvc.perform(post("/api/v1/" + route).contentType(MediaType.APPLICATION_JSON).content("{SYNTHETIC_PRIVATE_MARKER"))
                    .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                    .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_PRIVATE_MARKER"));
        }
        mvc.perform(get("/api/v1/capabilities")).andExpect(status().isOk())
                .andExpect(jsonPath("$.allowedOperations").isEmpty())
                .andExpect(jsonPath("$.narration.cachedReplayAvailable").value(true))
                .andExpect(jsonPath("$.narration.paidAvailable").value(false))
                .andExpect(jsonPath("$.narration.fixtureAvailable").value(false))
                .andExpect(jsonPath("$.narration.voices").isEmpty());
    }
}

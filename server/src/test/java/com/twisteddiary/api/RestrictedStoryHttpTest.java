package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"spring.profiles.active=sarvam", "SARVAM_API_KEY=fictional-not-a-key", "SARVAM_ENABLED=true"})
@AutoConfigureMockMvc
class RestrictedStoryHttpTest {
    @Autowired MockMvc mvc;
    @Test void restrictedStoriesStayDisabledBeforeParsingAndNeverReflectContent() throws Exception {
        mvc.perform(get("/api/v1/capabilities")).andExpect(status().isOk())
                .andExpect(jsonPath("$.mode").value("restricted"))
                .andExpect(jsonPath("$.allowedOperations").isEmpty())
                .andExpect(jsonPath("$.story.available").value(false));
        mvc.perform(post("/api/v1/stories").contentType(MediaType.APPLICATION_JSON).content("{SYNTHETIC_PRIVATE_MARKER"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_PRIVATE_MARKER"));
    }
}

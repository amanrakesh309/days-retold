package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static com.twisteddiary.api.FixtureRequests.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.client.RestClient;

@SpringBootTest(properties={"SARVAM_API_KEY=fictional-not-a-key", "twisted-diary.bulbul.enabled=true"})
@AutoConfigureMockMvc
class FoundationHttpTest {
    @Autowired MockMvc mvc;
    @Autowired ApplicationContext context;

    @Test void healthIsSmallAndUncached() throws Exception {
        mvc.perform(get("/api/v1/health")).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(content().json("{\"status\":\"UP\"}"));
    }

    @Test void defaultsToMockWithoutConstructingAnyHttpClient() throws Exception {
        mvc.perform(get("/api/v1/capabilities")).andExpect(status().isOk())
                .andExpect(jsonPath("$.schemaVersion").value(1))
                .andExpect(jsonPath("$.serverProfile").value("mock"))
                .andExpect(jsonPath("$.mode").value("mock"))
                .andExpect(jsonPath("$.access.displayName").doesNotExist())
                .andExpect(jsonPath("$.allowedOperations[0]").value("stories"))
                .andExpect(jsonPath("$.story.provider").value("fixture"))
                .andExpect(jsonPath("$.story.available").value(true))
                .andExpect(jsonPath("$.narration.model").value("bulbul:v4-pro"))
                .andExpect(jsonPath("$.narration.paidAvailable").value(false))
                .andExpect(jsonPath("$.narration.directionEnabled").value(false))
                .andExpect(jsonPath("$.narration.rulesVersion").value(1))
                .andExpect(jsonPath("$.narration.voices").isEmpty());
        assertThat(context.getBeansOfType(RestClient.class)).isEmpty();
        assertThat(context.getBeansOfType(com.twisteddiary.budget.SpendingLedger.class)).isEmpty();
        assertThat(context.getBean(com.twisteddiary.access.PaidProcessing.class).configured()).isFalse();
        assertThat(context.getBeanDefinitionNames()).noneMatch(name -> name.toLowerCase().contains("sarvamclient"));
    }

    @Test void knownUiRoutesForwardToTheShell() throws Exception {
        for (String route : new String[]{"/", "/home", "/files", "/today", "/diary", "/book", "/sample", "/operator", "/settings", "/login", "/register", "/privacy", "/feedback"}) {
            mvc.perform(get(route).accept(MediaType.TEXT_HTML)).andExpect(status().isOk())
                    .andExpect(forwardedUrl("/index.html"));
        }
    }

    @Test void unknownApiAndUnknownUiNeverForwardToTheShellEvenWithHtmlAccept() throws Exception {
        for (String route : new String[]{"/api/v1/not-found", "/api", "/not-a-ui-route", "/auth/not-found"}) {
            mvc.perform(get(route).accept(MediaType.TEXT_HTML)).andExpect(status().isNotFound())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"))
                    .andExpect(jsonPath("$.retryable").value(false))
                    .andExpect(jsonPath("$.operationId").isNotEmpty())
                    .andExpect(result -> assertThat(result.getResponse().getForwardedUrl()).isNull());
        }
    }

    @Test void unimplementedWritesAreDisabledBeforeReadingOrEchoingContent() throws Exception {
        for (String operation : new String[]{"narrations", "not-implemented"}) {
            mvc.perform(post("/api/v1/" + operation).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"excerpt\":\"SYNTHETIC_PRIVATE_MARKER\"}").accept(MediaType.TEXT_HTML))
                    .andExpect(status().isServiceUnavailable())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.code").value("OPERATIONS_DISABLED"))
                    .andExpect(jsonPath("$.retryable").value(false))
                    .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_PRIVATE_MARKER"));
        }
    }

    @Test void servletErrorEndpointAlwaysUsesSafeJson() throws Exception {
        mvc.perform(get("/error").accept(MediaType.TEXT_HTML)).andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }
}

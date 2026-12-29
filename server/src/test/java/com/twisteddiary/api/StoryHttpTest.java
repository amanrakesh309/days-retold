package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties={"SARVAM_API_KEY=fictional-not-a-key"})
@AutoConfigureMockMvc
class StoryHttpTest {
    @Autowired MockMvc mvc;
    private static final String FANTASY = "{\"excerpt\":\"A fictional writer chose an idea.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\"A floating city of letters.\"}}";
    private MockHttpServletRequestBuilder reviewed(String body) {
        return reviewed(body, "mock", UUID.randomUUID().toString());
    }
    private MockHttpServletRequestBuilder reviewed(String body, String mode, String id) {
        return post("/api/v1/stories").contentType(MediaType.APPLICATION_JSON)
                .header("X-Expected-Mode", mode).header("Idempotency-Key", id).content(body);
    }
    @Test void reviewedFantasyReturnsLabelledFixtureWithoutInheritedSampleHistory() throws Exception {
        String operation = UUID.randomUUID().toString();
        mvc.perform(reviewed(FANTASY, "mock", operation))
                .andExpect(status().isOk()).andExpect(header().string("X-Provider", "fixture"))
                .andExpect(header().string("X-Model", "fixture-v1"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.title").isNotEmpty()).andExpect(jsonPath("$.proposal.alias").isNotEmpty())
                .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("Architect", "Blue Door"));
    }
    @Test void modeAndActionIdAreRequiredAndAStaleModeDoesNotGenerate() throws Exception {
        mvc.perform(post("/api/v1/stories").contentType(MediaType.APPLICATION_JSON).content(FANTASY))
                .andExpect(status().isBadRequest());
        mvc.perform(reviewed(FANTASY, "local", UUID.randomUUID().toString()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("MODE_CHANGED"));
        mvc.perform(post("/api/v1/stories").header("X-Expected-Mode", "mock").header("Idempotency-Key", "not-a-uuid")
                .contentType(MediaType.APPLICATION_JSON).content(FANTASY)).andExpect(status().isBadRequest());
    }
    @Test void comedyForbidsEvenNullContextAndFantasyRequiresASetting() throws Exception {
        for (String body : new String[]{
                "{\"excerpt\":\"Fiction.\",\"style\":\"comedy\",\"language\":\"en-IN\",\"context\":null}",
                "{\"excerpt\":\"Fiction.\",\"style\":\"fantasy\",\"language\":\"en-IN\"}",
                "{\"excerpt\":\"Fiction.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\" \"}}"}) {
            mvc.perform(reviewed(body)).andExpect(status().isUnprocessableContent());
        }
        mvc.perform(reviewed("{\"excerpt\":\"Fiction.\",\"style\":\"comedy\",\"language\":\"hi-IN\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.proposal").isEmpty())
                .andExpect(result -> assertThat(result.getResponse().getContentAsString()).contains("लेखक"));
    }
    @Test void rejectsUnknownTypesLimitsAndMalformedJsonWithoutEchoingTheInput() throws Exception {
        for (String body : new String[]{FANTASY.replace("\"language\":\"en-IN\"", "\"language\":\"en-US\""),
                FANTASY.replace("\"excerpt\":", "\"provider\":\"SYNTHETIC_PRIVATE_MARKER\",\"excerpt\":"),
                FANTASY.replace("A fictional writer chose an idea.", "x".repeat(2001)),
                FANTASY.replace("A floating city of letters.", "x".repeat(501)),
                FANTASY.replace("\"setting\":", "\"unknown\":true,\"setting\":"),
                FANTASY.replace("\"A fictional writer chose an idea.\"", "12")}) {
            mvc.perform(reviewed(body)).andExpect(status().isUnprocessableContent())
                    .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_PRIVATE_MARKER"));
        }
        mvc.perform(reviewed("{broken")).andExpect(status().isBadRequest());
        mvc.perform(reviewed(" ".repeat(32769))).andExpect(status().isPayloadTooLarge());
    }
    @Test void unicodeLimitsCountCodePointsAndNeverApplyTheOriginalsUtf16Length() throws Exception {
        mvc.perform(reviewed(FANTASY.replace("A fictional writer chose an idea.", "😀".repeat(2000))))
                .andExpect(status().isOk());
        mvc.perform(reviewed(FANTASY.replace("A fictional writer chose an idea.", "😀".repeat(2001))))
                .andExpect(status().isUnprocessableContent());
    }
    @Test void duplicateJsonKeysAndTrailingValuesAreSyntaxErrors() throws Exception {
        mvc.perform(reviewed(FANTASY.replace("\"excerpt\":", "\"excerpt\":\"first\",\"excerpt\":")))
                .andExpect(status().isBadRequest());
        mvc.perform(reviewed(FANTASY + " {}" )).andExpect(status().isBadRequest());
    }
    @Test void malformedFactsAndExplicitNullOptionalContextAreRejected() throws Exception {
        String facts = "\"facts\":[{\"kind\":\"place\",\"name\":\"Quay\",\"fact\":\"A quiet place.\"}]";
        for (String extra : new String[]{"\"alias\":null", facts.replace("place", "animal"),
                facts.replace("Quay", "x".repeat(81)), facts.replace("A quiet place.", "x".repeat(161)),
                "\"facts\":[{}, {}, {}, {}]"}) {
            mvc.perform(reviewed(FANTASY.replace("\"setting\":", extra + ",\"setting\":")))
                    .andExpect(status().isUnprocessableContent());
        }
    }
    @Test void safeFailuresKeepTheReviewedActionId() throws Exception {
        String id = UUID.randomUUID().toString();
        mvc.perform(reviewed(FANTASY, "local", id)).andExpect(status().isConflict())
                .andExpect(header().string("X-Operation-Id", id)).andExpect(jsonPath("$.operationId").value(id));
        mvc.perform(reviewed("{bad", "mock", id)).andExpect(status().isBadRequest())
                .andExpect(header().string("X-Operation-Id", id)).andExpect(jsonPath("$.operationId").value(id));
    }
    @Test void repeatedActionIdNeverDispatchesAgainAndReturnsOnlySafeMetadata() throws Exception {
        String id = UUID.randomUUID().toString();
        var command = post("/api/v1/stories").contentType(MediaType.APPLICATION_JSON)
                .header("X-Expected-Mode", "mock").header("Idempotency-Key", id).content(FANTASY);
        mvc.perform(command).andExpect(status().isOk()).andExpect(header().string("X-Operation-Id", id));
        mvc.perform(command).andExpect(status().isConflict()).andExpect(jsonPath("$.operationId").value(id))
                .andExpect(jsonPath("$.code").value("DUPLICATE_OPERATION"));
    }
    @Test void explicitReviewedDetailIsHonouredByTheLabelledMockFixture() throws Exception {
        String body = "{\"excerpt\":\"I chose Silver Door.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\"A fictional city.\",\"requiredDetail\":{\"kind\":\"place\",\"name\":\"Silver Door\"}}}";
        mvc.perform(reviewed(body)).andExpect(status().isOk()).andExpect(header().string("X-Provider", "fixture"))
                .andExpect(jsonPath("$.title").value("A Fictional Detail"))
                .andExpect(jsonPath("$.scene").value(org.hamcrest.Matchers.containsString("Silver Door")))
                .andExpect(jsonPath("$.proposal.detail.kind").value("place"))
                .andExpect(jsonPath("$.proposal.detail.name").value("Silver Door"))
                .andExpect(jsonPath("$.proposal.detail.fact").isNotEmpty());
        mvc.perform(reviewed(body.replace("I chose Silver Door.", "I chose a door.")))
                .andExpect(status().isUnprocessableContent()).andExpect(jsonPath("$.code").value("INVALID_STORY_REQUEST"));
    }
}

package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest(properties={"SARVAM_API_KEY=fictional-not-a-key", "SARVAM_ENABLED=true"})
@AutoConfigureMockMvc
class FixtureServicesHttpTest {
    @Autowired MockMvc mvc;
    @Test void optionalLanguageHintIsExactAndNeverExpandsFixtureCoverage() throws Exception {
        mvc.perform(reviewed("/api/v1/transcriptions?mode=codemix&language=hi-IN",UUID.randomUUID().toString()).contentType("audio/wav").content(wav(160))).andExpect(status().isOk());
        for(String query:java.util.List.of("mode=codemix&language=hi-IN&language=en-IN","mode=codemix&language=fr-FR","mode=codemix&language=ta-IN","mode=codemix&language=unknown&extra=1")) {
            mvc.perform(reviewed("/api/v1/transcriptions?"+query,UUID.randomUUID().toString()).contentType("audio/wav").content(wav(160))).andExpect(status().isBadRequest());
        }
    }
    static final String EN = "I did not send the proposal.";
    static final String HI = "मैंने प्रस्ताव नहीं भेजा।";
    private MockHttpServletRequestBuilder reviewed(String path, String id) {
        return post(path).header("X-Expected-Mode", "mock").header("Idempotency-Key", id);
    }
    private MockHttpServletRequestBuilder transcribe(byte[] wav) {
        return reviewed("/api/v1/transcriptions?mode=codemix", UUID.randomUUID().toString()).contentType("audio/wav").content(wav);
    }
    private MockHttpServletRequestBuilder translate(String body) {
        return reviewed("/api/v1/translations", UUID.randomUUID().toString()).contentType(MediaType.APPLICATION_JSON).content(body);
    }
    static byte[] wav(int samples) {
        byte[] result = new byte[44 + samples * 2];
        ByteBuffer data = ByteBuffer.wrap(result).order(ByteOrder.LITTLE_ENDIAN);
        data.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(result.length - 8)
                .put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII)).putInt(16).putShort((short)1)
                .putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16)
                .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(samples * 2);
        return result;
    }
    @Test void fixtureCapabilitiesDescribeOnlyAvailableOperationsAndLocalReplay() throws Exception {
        mvc.perform(get("/api/v1/capabilities")).andExpect(status().isOk())
                .andExpect(jsonPath("$.allowedOperations.length()").value(3))
                .andExpect(jsonPath("$.allowedOperations[1]").value("transcriptions"))
                .andExpect(jsonPath("$.allowedOperations[2]").value("translations"))
                .andExpect(jsonPath("$.narration.paidAvailable").value(false))
                .andExpect(jsonPath("$.narration.cachedReplayAvailable").value(true))
                .andExpect(jsonPath("$.narration.provider").value("disabled"))
                .andExpect(jsonPath("$.narration.fixtureAvailable").value(false))
                .andExpect(jsonPath("$.narration.voices").isEmpty());
    }
    @Test void consentedCanonicalWavReturnsAnHonestFixedTranscriptWithActionMetadata() throws Exception {
        String id = UUID.randomUUID().toString();
        mvc.perform(reviewed("/api/v1/transcriptions?mode=codemix", id).contentType("audio/wav").content(wav(16000)))
                .andExpect(status().isOk()).andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(header().string("X-Provider", "fixture")).andExpect(header().string("X-Model", "fixture-v1"))
                .andExpect(header().string("X-Operation-Id", id)).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.transcript").value("Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua."))
                .andExpect(jsonPath("$.detectedLanguage").isEmpty());
        mvc.perform(reviewed("/api/v1/transcriptions?mode=transcribe", UUID.randomUUID().toString())
                        .contentType("audio/wav").content(wav(480000))).andExpect(status().isOk());
    }
    @Test void malformedOrNonCanonicalAudioNeverGetsAResult() throws Exception {
        byte[] valid = wav(160);
        for (int offset : new int[]{0, 4, 8, 12, 16, 20, 22, 24, 28, 32, 34, 36, 40}) {
            byte[] broken = valid.clone(); broken[offset] ^= 1;
            mvc.perform(transcribe(broken)).andExpect(status().isUnprocessableContent())
                    .andExpect(jsonPath("$.code").value("INVALID_AUDIO"));
        }
        for (byte[] broken : new byte[][]{new byte[0], Arrays.copyOf(valid, 43), wav(0), Arrays.copyOf(valid, valid.length - 1), Arrays.copyOf(valid, valid.length + 2)}) {
            mvc.perform(transcribe(broken)).andExpect(status().isUnprocessableContent());
        }
        mvc.perform(transcribe(wav(480001))).andExpect(status().isContentTooLarge());
        mvc.perform(reviewed("/api/v1/transcriptions?mode=codemix", UUID.randomUUID().toString())
                .contentType("audio/webm").content(valid)).andExpect(status().isUnsupportedMediaType());
    }
    @Test void modeEnumAndReviewedRuntimeAreRequiredBeforeFixtureDispatch() throws Exception {
        for (String query : new String[]{"", "?mode=unknown", "?mode=transcribe&mode=codemix", "?mode=codemix&provider=sarvam"}) {
            mvc.perform(reviewed("/api/v1/transcriptions" + query, UUID.randomUUID().toString())
                    .contentType("audio/wav").content(wav(1))).andExpect(status().isBadRequest());
        }
        String id = UUID.randomUUID().toString();
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").header("X-Expected-Mode", "local")
                        .header("Idempotency-Key", id).contentType("audio/wav").content(wav(1)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("MODE_CHANGED"))
                .andExpect(header().string("X-Operation-Id", id));
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").contentType("audio/wav").content(wav(1)))
                .andExpect(status().isBadRequest());
    }
    @Test void exactPairedNegationWorksInBothDirectionsAndOnlyReturnsText() throws Exception {
        for (String body : new String[]{"{\"text\":\"" + EN + "\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}",
                "{\"text\":\"" + HI + "\",\"sourceLanguage\":\"hi-IN\",\"targetLanguage\":\"en-IN\"}"}) {
            mvc.perform(translate(body)).andExpect(status().isOk())
                    .andExpect(header().string("X-Provider", "fixture")).andExpect(header().string("X-Model", "fixture-v1"))
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.text").value(body.contains("\"sourceLanguage\":\"en-IN\"") ? HI : EN))
                    .andExpect(jsonPath("$.title").doesNotExist()).andExpect(jsonPath("$.context").doesNotExist());
        }
    }
    @Test void unsupportedFixtureTranslationIsUnavailableInsteadOfAnUnrelatedPassage() throws Exception {
        mvc.perform(translate("{\"text\":\"SYNTHETIC_DIARY_MARKER no matching fixture.\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"))
                .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("FIXTURE_UNAVAILABLE"))
                .andExpect(result -> assertThat(result.getResponse().getContentAsString()).doesNotContain("SYNTHETIC_DIARY_MARKER", "Blue Door"));
    }
    @Test void translationStrictlyRejectsUnknownFieldsTypesLanguagesMarkupAndOversize() throws Exception {
        for (String body : new String[]{
                "{\"text\":\"hello\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"en-IN\"}",
                "{\"text\":\"hello\",\"sourceLanguage\":\"en-US\",\"targetLanguage\":\"hi-IN\"}",
                "{\"text\":12,\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}",
                "{\"text\":\"hello\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\",\"context\":null}",
                "{\"text\":\"<whisper>hello\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}",
                "{\"text\":\"[SIGH] hello\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}",
                "{\"text\":\"" + "😀".repeat(1001) + "\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"}) {
            mvc.perform(translate(body)).andExpect(status().isUnprocessableContent());
        }
        mvc.perform(translate("{broken")).andExpect(status().isBadRequest());
        mvc.perform(translate("{\"text\":\"first\",\"text\":\"second\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(translate("{\"text\":\"hello\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"} {}"))
                .andExpect(status().isBadRequest());
        mvc.perform(translate("{\"text\":\"" + "😀".repeat(1000) + "\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"))
                .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("FIXTURE_UNAVAILABLE"));
    }
    @Test void actionIdsCannotDispatchTwiceOrAcrossAnotherOperation() throws Exception {
        String id = UUID.randomUUID().toString();
        mvc.perform(reviewed("/api/v1/transcriptions?mode=codemix", id).contentType("audio/wav").content(wav(1)))
                .andExpect(status().isOk());
        mvc.perform(reviewed("/api/v1/transcriptions?mode=codemix", id).contentType("audio/wav").content(wav(1)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_OPERATION"));
        mvc.perform(reviewed("/api/v1/translations", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"text\":\"" + EN + "\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"))
                .andExpect(status().isConflict());
        mvc.perform(reviewed("/api/v1/stories", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"excerpt\":\"A fictional page.\",\"style\":\"comedy\",\"language\":\"en-IN\"}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_OPERATION"));
    }
}

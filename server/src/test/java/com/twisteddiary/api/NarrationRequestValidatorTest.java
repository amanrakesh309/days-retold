package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.*;
import com.twisteddiary.providers.sarvam.SarvamRehearsal.VoicePair;
import com.twisteddiary.speech.NarrationRequestValidator;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryFailure;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class NarrationRequestValidatorTest {
    private static final Set<VoicePair> VOICES = Set.of(new VoicePair("bulbul:v4-pro", "fictional-en", Language.EN_IN));
    private static Narrator.Request part(String text, Narrator.Delivery delivery, Emotion emotion, Sound sound) {
        return new Narrator.Request(UUID.randomUUID(), 0, 1, Language.EN_IN, "fictional-en", delivery, text, emotion, sound, 1);
    }
    @Test void countsCompletedTagsAndBothUnicodeCeilingsWithoutChangingWords() {
        for (int length : new int[]{499,500}) assertThat(NarrationRequestValidator.validate(part("a".repeat(length), Narrator.Delivery.PLAIN, null,null),VOICES,"bulbul:v4-pro")).hasSize(length);
        assertThatThrownBy(() -> NarrationRequestValidator.validate(part("a".repeat(501), Narrator.Delivery.PLAIN,null,null),VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        assertThat(NarrationRequestValidator.validate(part("a".repeat(491), Narrator.Delivery.DIRECTED,Emotion.WHISPER,null),VOICES,"bulbul:v4-pro")).isEqualTo("<whisper>"+"a".repeat(491));
        assertThatThrownBy(() -> NarrationRequestValidator.validate(part("a".repeat(492), Narrator.Delivery.DIRECTED,Emotion.WHISPER,null),VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        assertThatThrownBy(() -> NarrationRequestValidator.validate(part("😀".repeat(251), Narrator.Delivery.PLAIN,null,null),VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        assertThat(NarrationRequestValidator.validate(part("दरवाज़ा खुला।", Narrator.Delivery.DIRECTED,Emotion.WHISPER,Sound.SIGH),VOICES,"bulbul:v4-pro")).isEqualTo("<whisper>दरवाज़ा खुला। [SIGH]");
    }
    @Test void forgedVoiceStaleRulesRawControlAndPlainDirectionAreRejected() {
        for (String unsafe : new String[]{"<whisper>word", "word [SIGH]", "word [FAKE]", "\uD800", " "}) {
            assertThatThrownBy(() -> NarrationRequestValidator.validate(part(unsafe,Narrator.Delivery.PLAIN,null,null),VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        }
        assertThatThrownBy(() -> NarrationRequestValidator.validate(part("Hello.",Narrator.Delivery.PLAIN,Emotion.HAPPY,null),VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        assertThatThrownBy(() -> NarrationRequestValidator.validate(part("Hello.",Narrator.Delivery.PLAIN,null,null),Set.of(),"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        for (Narrator.Request bad : new Narrator.Request[]{
                new Narrator.Request(UUID.randomUUID(),1,1,Language.EN_IN,"fictional-en",Narrator.Delivery.PLAIN,"Hello.",null,null,1),
                new Narrator.Request(UUID.randomUUID(),0,9,Language.EN_IN,"fictional-en",Narrator.Delivery.PLAIN,"Hello.",null,null,1),
                new Narrator.Request(UUID.randomUUID(),0,1,Language.EN_IN,"fictional-en",Narrator.Delivery.PLAIN,"Hello.",null,null,2)}) {
            assertThatThrownBy(() -> NarrationRequestValidator.validate(bad,VOICES,"bulbul:v4-pro")).isInstanceOf(StoryFailure.class);
        }
    }
    @Test void parsesOnlyTheStrictApplicationContract() {
        String json="{\"playbackId\":\"965309f1-531a-4b66-8f64-f2223001e8f2\",\"partIndex\":0,\"partCount\":1,\"language\":\"en-IN\",\"voiceId\":\"fictional-en\",\"delivery\":\"plain\",\"text\":\"Hello.\",\"emotion\":null,\"soundAfter\":null,\"rulesVersion\":1}";
        assertThat(NarrationRequestValidator.request(json.getBytes(StandardCharsets.UTF_8)).text()).isEqualTo("Hello.");
        for (String invalid : new String[]{json.replace("\"partIndex\":0", "\"partIndex\":0.5"),json.replace("\"partCount\":1", "\"partCount\":null"),json.replace("\"plain\"", "\"other\""),json.replace("\"text\":", "\"model\":\"forged\",\"text\":"),json.replace("\"text\":", "\"text\":\"other\",\"text\":")}) {
            assertThatThrownBy(() -> NarrationRequestValidator.request(invalid.getBytes(StandardCharsets.UTF_8))).isInstanceOf(StoryFailure.class);
        }
    }
}

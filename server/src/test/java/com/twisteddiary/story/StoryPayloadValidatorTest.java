package com.twisteddiary.story;

import static org.assertj.core.api.Assertions.*;

import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import org.junit.jupiter.api.Test;

class StoryPayloadValidatorTest {
    private final StoryPayloadValidator validator = new StoryPayloadValidator();
    private Response response(String title, String scene, Proposal proposal) {
        return new Response(title, scene, List.of(), proposal);
    }
    @Test void generatedCoreRejectsUnsafeControlCharactersInEveryTextField() {
        for (int point = 0; point <= 127; point++) {
            if (point > 31 && point != 127 || point == 9 || point == 10 || point == 13) continue;
            String unsafe = "Fiction" + (char) point + "continued";
            var clean = new Proposal("Roads", "Traveller", new Fact(FactKind.OBJECT, "Lantern", "A light."), "A first step.", "What next?");
            for (Response invalid : List.of(response(unsafe, "A scene.", clean), response("A title", unsafe, clean),
                    response("A title", "A scene.", new Proposal(unsafe, clean.alias(), clean.detail(), clean.recap(), clean.thread())),
                    response("A title", "A scene.", new Proposal(clean.bookTitle(), unsafe, clean.detail(), clean.recap(), clean.thread())),
                    response("A title", "A scene.", new Proposal(clean.bookTitle(), clean.alias(), new Fact(FactKind.OBJECT, unsafe, "A light."), clean.recap(), clean.thread())),
                    response("A title", "A scene.", new Proposal(clean.bookTitle(), clean.alias(), new Fact(FactKind.OBJECT, "Lantern", unsafe), clean.recap(), clean.thread())),
                    response("A title", "A scene.", new Proposal(clean.bookTitle(), clean.alias(), clean.detail(), unsafe, clean.thread())),
                    response("A title", "A scene.", new Proposal(clean.bookTitle(), clean.alias(), clean.detail(), clean.recap(), unsafe)))) {
                assertThatThrownBy(() -> validator.response(invalid, Style.FANTASY)).isInstanceOfSatisfying(StoryFailure.class,
                        failure -> { assertThat(failure.status()).isEqualTo(502); assertThat(failure.code()).isEqualTo("INVALID_PROVIDER_RESPONSE"); });
            }
        }
    }
    @Test void generatedLineBreaksAndTabsRemainExact() {
        var result = validator.response(response("A title", "The traveller paused.\n\tA lantern glowed.\r\nThe road waited.",
                new Proposal(null, null, null, "A light.\nA first step.\t", "What next?\r\n")), Style.FANTASY);
        assertThat(result.scene()).isEqualTo("The traveller paused.\n\tA lantern glowed.\r\nThe road waited.");
        assertThat(result.proposal().recap()).isEqualTo("A light.\nA first step.\t");
        assertThat(result.proposal().thread()).isEqualTo("What next?\r\n");
    }
    @Test void bracketedEmotionAndSoundControlsNeverEnterGeneratedCore() {
        for (String token : List.of("happy", "sad", "angry", "fear", "confused", "lust", "whisper", "shout", "LAUGH", "CRY", "SIGH", "COUGH", "WhIsPeR")) {
            assertThatThrownBy(() -> validator.response(response("A title", "The traveller paused. [" + token + "]", null), Style.COMEDY))
                    .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(502));
        }
    }
}

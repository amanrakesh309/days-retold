package com.twisteddiary.story;

import static org.assertj.core.api.Assertions.*;

import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import java.nio.charset.StandardCharsets;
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
    private Request requiring(FactKind kind, String name) {
        return new Request("I chose the Blue Door.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, List.of(), null, null, null, new RequiredDetail(kind, name)));
    }
    private Response requiredResponse(Fact detail, String scene) {
        return response("A fictional door", scene, new Proposal(null, null, detail, "The Blue Door waited.", null));
    }
    @Test void explicitRequirementRejectsNullWrongKindWrongNameAndRecapOnlyWithoutRepair() {
        Request request = requiring(FactKind.PLACE, "Blue Door");
        for (Response invalid : List.of(
                requiredResponse(null, "The Blue Door waited."),
                requiredResponse(new Fact(FactKind.OBJECT, "Blue Door", "It waited."), "The Blue Door waited."),
                requiredResponse(new Fact(FactKind.PLACE, "blue door", "It waited."), "The Blue Door waited."),
                requiredResponse(new Fact(FactKind.PLACE, "Blue Door", "It waited."), "The traveller waited."),
                requiredResponse(new Fact(FactKind.PLACE, "Blue Door", "...—?!"), "The Blue Door waited."))) {
            assertThatThrownBy(() -> validator.response(invalid, request)).isInstanceOfSatisfying(StoryFailure.class, failure -> {
                assertThat(failure.status()).isEqualTo(502);
                assertThat(failure.code()).isEqualTo("STORY_REQUIREMENT_UNMET");
                assertThat(failure.retryable()).isFalse();
                assertThat(failure.getCause()).isNull();
                assertThat(failure.toString()).doesNotContain("Blue Door", "traveller");
            });
        }
        assertThatThrownBy(() -> validator.response("{\"title\":\"A title\",\"scene\":\"The Blue Door waited.\",\"proposal\":{}}".getBytes(StandardCharsets.UTF_8), request))
                .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.code()).isEqualTo("STORY_REQUIREMENT_UNMET"));
    }
    @Test void explicitRequirementAcceptsExactDetailAndUnicodeLettersOrNumbersInItsFact() {
        for (String fact : List.of("The chosen passage waited.", "दरवाज़ा चुना गया।", "२", "Ⅻ", "½")) {
            Response exact = requiredResponse(new Fact(FactKind.PLACE, "Blue Door", fact), "The Blue Door waited.");
            assertThat(validator.response(exact, requiring(FactKind.PLACE, "Blue Door"))).isEqualTo(exact);
        }
    }
    @Test void legacyNoRequirementRetainsNullDetailAndNullableIdentityForManualRecovery() {
        Request request = new Request("A fictional pause.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, List.of(), null, null, null));
        Response valid = response("A pause", "The traveller paused.", new Proposal(null, null, null, "The traveller paused.", null));
        assertThat(validator.response(valid, request)).isEqualTo(valid);
        assertThat(request.context().requiredDetail()).isNull();
    }
    @Test void requiredDetailUsesOnlyExactReviewedExcerptOrSelectedMatchingFact() {
        String template = "{\"excerpt\":\"A fictional pause.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\"A fictional city.\",\"requiredDetail\":{\"kind\":\"place\",\"name\":\"Blue Door\"}%s}}";
        assertThat(request(template.formatted("").replace("A fictional pause.", "I chose Blue Door.")).context().requiredDetail().name()).isEqualTo("Blue Door");
        String selected = ",\"facts\":[{\"kind\":\"place\",\"name\":\"Blue Door\",\"fact\":\"It was chosen.\"}]";
        assertThat(request(template.formatted(selected)).context().requiredDetail().kind()).isEqualTo(FactKind.PLACE);
        for (String invalid : List.of(template.formatted(""), template.formatted(selected.replace("\"place\"", "\"object\"")),
                template.formatted(selected.replace("\"place\"", "\"object\"")).replace("A fictional pause.", "I chose Blue Door."),
                template.formatted(",\"recap\":\"The Blue Door waited.\""), template.formatted(",\"thread\":\"Where is Blue Door?\""),
                template.formatted(",\"alias\":\"Blue Door\""), template.formatted(selected).replace("Blue Door", "blue door").replace("\"name\":\"blue door\"}", "\"name\":\"Blue Door\"}"))) {
            assertInvalidRequest(invalid);
        }
    }
    @Test void requiredDetailCorrectionMustBeReviewedAndCannotAddFactsUnknownFieldsOrInvalidText() {
        String valid = "{\"excerpt\":\"I chose Silver Door.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\"A fictional city.\",\"nameHint\":\"Silver Door\",\"requiredDetail\":{\"kind\":\"place\",\"name\":\"Silver Door\"}}}";
        assertThat(request(valid).context().nameHint()).isEqualTo("Silver Door");
        for (String invalid : List.of(valid.replace("\"nameHint\":\"Silver Door\"", "\"nameHint\":\"Blue Door\""),
                valid.replace("I chose Silver Door.", "I chose Blue Door."),
                valid.replace("\"kind\":\"place\"", "\"kind\":\"animal\""),
                valid.replace("\"kind\":\"place\"", "\"kind\":12"),
                valid.replace("\"name\":\"Silver Door\"", "\"name\":null"),
                valid.replace("\"name\":\"Silver Door\"", "\"name\":\" \""),
                valid.replace("Silver Door", "x".repeat(81)),
                valid.replace("\"name\":\"Silver Door\"", "\"name\":\"Silver Door\",\"fact\":\"Do not send this.\""),
                valid.replace("\"requiredDetail\":{\"kind\":\"place\",\"name\":\"Silver Door\"}", "\"requiredDetail\":null"),
                valid.replace("Silver Door", "Silver\\u0000Door"),
                valid.replace("Silver Door", "Silver<Door>"),
                valid.replace("Silver Door", "Silver[whisper]Door"),
                valid.replace("\"requiredDetail\":", "\"bookPhase\":\"first\",\"requiredDetail\":"))) assertInvalidRequest(invalid);
    }
    private Request request(String json) { return validator.request(json.getBytes(StandardCharsets.UTF_8)); }
    @Test void boundedReviewedContinuityRejectsExtraHistoryAndHiddenFields() {
        String template = "{\"excerpt\":\"A fictional page.\",\"style\":\"fantasy\",\"language\":\"en-IN\",\"context\":{\"setting\":\"A city.\",%s}}";
        String opening = "{\"title\":\"The Gate\",\"opening\":\"A letter crossed the threshold.\"}";
        var accepted = request(template.formatted("\"recentChapters\":[" + opening + "],\"resolvedThreads\":[\"Which gate?\"]"));
        assertThat(accepted.context().recentChapters()).hasSize(1);
        assertThat(accepted.context().resolvedThreads()).containsExactly("Which gate?");
        for (String invalid : List.of(
                "\"recentChapters\":[" + String.join(",", java.util.Collections.nCopies(4, opening)) + "]",
                "\"recentChapters\":[" + opening.replace("The Gate", "x".repeat(81)) + "]",
                "\"recentChapters\":[" + opening.replace("A letter crossed the threshold.", "x".repeat(161)) + "]",
                "\"recentChapters\":[" + opening.replace("\"title\":", "\"entryId\":\"hidden\",\"title\":") + "]",
                "\"resolvedThreads\":[\"a\",\"b\",\"c\",\"d\"]",
                "\"resolvedThreads\":[\"" + "x".repeat(161) + "\"]",
                "\"resolvedThreads\":[null]")) assertInvalidRequest(template.formatted(invalid));
        String response = "{\"title\":\"A Page\",\"scene\":\"The traveller wrote.\",\"proposal\":{\"bookTitle\":null,\"alias\":null,\"detail\":null,\"recap\":\"A page was written.\",\"thread\":null,\"resolvesPreviousThread\":\"true\"}}";
        assertThatThrownBy(() -> validator.response(response.getBytes(StandardCharsets.UTF_8), Style.FANTASY)).isInstanceOf(StoryFailure.class);
    }
    private void assertInvalidRequest(String json) {
        assertThatThrownBy(() -> request(json)).isInstanceOfSatisfying(StoryFailure.class, failure -> {
            assertThat(failure.status()).isEqualTo(422); assertThat(failure.code()).isEqualTo("INVALID_STORY_REQUEST");
            assertThat(failure.toString()).doesNotContain("Door", "fictional", "Do not send");
        });
    }
}

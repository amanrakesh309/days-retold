package com.twisteddiary.providers;

import static org.assertj.core.api.Assertions.assertThat;

import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryPayloadValidator;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

/** These exercise the labelled mock provider, not the quality of a generated model response. */
class FictionalRequiredDetailTest {
    private final FictionalProviders.Story provider = new FictionalProviders.Story();

    @ParameterizedTest
    @EnumSource(value=Language.class,names={"EN_IN","HI_IN"})
    void requiredPlaceTurnsANamedIdeaIntoAPhysicalStoryLocation(Language language) {
        for (String name : List.of("Silver Arch", "Blue Door")) {
            Request request = request(language, FactKind.PLACE, name, null);
            Response response = provider.generate(request);
            assertThat(response.scene()).contains(name);
            assertThat(response.proposal().detail()).isEqualTo(new Fact(FactKind.PLACE, name,
                    language == Language.HI_IN ? "इसके प्रवेश पर पत्थर की चौखट थी।" : "A stone threshold marked its entrance."));
            assertThat(response.scene()).contains(language == Language.HI_IN ? "यह शहर का एक मार्ग था" : "a passage in the city");
            assertThat(response.scene()).contains(language == Language.HI_IN ? "पर खड़ा था" : "stood at");
            assertThat(response.scene()).contains(language == Language.HI_IN ? "पत्थर की चौखट" : "stone threshold");
            assertThat(new StoryPayloadValidator().response(response, request)).isEqualTo(response);
        }
    }

    @ParameterizedTest
    @EnumSource(value=Language.class,names={"EN_IN","HI_IN"})
    void requiredPersonAppearsAsACharacterRatherThanAPlaceOrNameOnly(Language language) {
        Response response = provider.generate(request(language, FactKind.PERSON, "Mira", null));
        assertThat(response.scene()).contains("Mira", language == Language.HI_IN ? "यात्री से हुई" : "a fellow traveller");
        assertThat(response.proposal().detail()).isEqualTo(new Fact(FactKind.PERSON, "Mira",
                language == Language.HI_IN ? "रास्ते के किनारे दूसरे यात्री का अभिवादन किया।"
                        : "A fellow traveller exchanged a greeting beside the road."));
        assertThat(response.scene()).doesNotContain("a passage in the city", "शहर का एक मार्ग");
    }

    @ParameterizedTest
    @EnumSource(value=Language.class,names={"EN_IN","HI_IN"})
    void requiredObjectAppearsAsAnItemRatherThanAPlaceOrNameOnly(Language language) {
        Response response = provider.generate(request(language, FactKind.OBJECT, "Amber Token", null));
        assertThat(response.scene()).contains("Amber Token", language == Language.HI_IN ? "हाथ में लिया" : "held");
        assertThat(response.proposal().detail()).isEqualTo(new Fact(FactKind.OBJECT, "Amber Token",
                language == Language.HI_IN ? "इसकी चिकनी सतह शाम की रोशनी में चमकी।"
                        : "Its smooth surface caught the evening light."));
        assertThat(response.scene()).doesNotContain("a passage in the city", "शहर का एक मार्ग");
    }

    @ParameterizedTest
    @EnumSource(value=Language.class,names={"EN_IN","HI_IN"})
    void mockContinuationAddsANewActionAndRecapInsteadOfRepeatingItsFirstScene(Language language) {
        for (FactKind kind : FactKind.values()) {
            Request firstRequest = request(language, kind, "Silver Arch", null);
            Response first = provider.generate(firstRequest);
            Context context = new Context(firstRequest.context().setting(), first.proposal().alias(),
                    List.of(first.proposal().detail()), first.proposal().recap(), null, null,
                    firstRequest.context().requiredDetail());
            Request continuation = new Request("A fictional next step.", Style.FANTASY, language, context);
            Response next = provider.generate(continuation);
            assertThat(next.scene()).isNotEqualTo(first.scene());
            assertThat(next.proposal().recap()).isNotEqualTo(first.proposal().recap());
            assertThat(new StoryPayloadValidator().response(next, continuation)).isEqualTo(next);
        }
    }

    @ParameterizedTest
    @EnumSource(value=Language.class,names={"EN_IN","HI_IN"})
    void requiredDetailUsesTheApprovedAliasWithoutProposingAConflictingIdentity(Language language) {
        Response response = provider.generate(request(language, FactKind.PLACE, "Silver Arch", "The Cartographer"));
        assertThat(response.scene()).contains("The Cartographer").doesNotContain("The Traveller", "यात्री");
        assertThat(response.proposal().recap()).contains("The Cartographer");
        assertThat(response.proposal().alias()).isNull();
        assertThat(response.proposal().bookTitle()).isNull();
    }

    private Request request(Language language, FactKind kind, String name, String alias) {
        return new Request("I had three ideas for a fictional story. I chose one and called it the " + name + ".",
                Style.FANTASY, language, new Context("A lantern city where hidden doors appear at dusk.",
                        alias, List.of(), null, null, null, new RequiredDetail(kind, name)));
    }
}

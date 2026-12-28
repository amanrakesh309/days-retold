package com.twisteddiary.providers;

import static org.assertj.core.api.Assertions.*;

import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.translation.Translator;
import org.junit.jupiter.api.Test;

class FictionalProvidersTest {
    @Test void namedMockTranslationUsesAMatchingTitleAndPreservesTheSelectedAlias() {
        var request = new Translator.Request("The Traveller took a first step into the evening light. A small idea became a lantern for the road. The next page was still unwritten.",
                StoryContracts.Language.EN_IN, StoryContracts.Language.HI_IN, "A Beginning", java.util.List.of("The Traveller"));
        var response = com.twisteddiary.translation.TranslationValidator.response(new FictionalProviders.Translation().translate(request), request);
        assertThat(response.title()).isEqualTo("सफ़र की शुरुआत");
        assertThat(response.text()).startsWith("The Traveller ने");
    }
    @Test void fantasyAndComedyExamplesAreDeterministicAndComedyHasNoMemory() {
        var provider = new FictionalProviders.Story();
        var fantasy = new StoryContracts.Request("Fictional input", StoryContracts.Style.FANTASY, StoryContracts.Language.EN_IN, null);
        assertThat(provider.generate(fantasy)).isEqualTo(provider.generate(fantasy));
        assertThat(provider.generate(fantasy).scene()).contains("The Traveller").doesNotContain("The Architect", "Blue Door");
        var comedy = new StoryContracts.Request("Fictional input", StoryContracts.Style.COMEDY, StoryContracts.Language.EN_IN, null);
        assertThat(provider.generate(comedy).proposal()).isNull();
        assertThat(provider.generate(comedy).scene()).doesNotContain("Blue Door", "Architect");
    }

    @Test void unpairedTextCannotReceiveAnUnrelatedTranslation() {
        var provider = new FictionalProviders.Translation();
        var exact = new Translator.Request("The Blue Door... it knocked back.", StoryContracts.Language.EN_IN, StoryContracts.Language.HI_IN);
        assertThat(provider.translate(exact).text()).isEqualTo("नीले दरवाज़े ने... जवाब में दस्तक दी।");
        assertThatThrownBy(() -> provider.translate(new Translator.Request("Different fictional text", StoryContracts.Language.EN_IN, StoryContracts.Language.HI_IN)))
                .isInstanceOf(ProviderUnavailableException.class);
    }

    @Test void missingApprovedAudioAlwaysReportsUnavailable() {
        assertThatThrownBy(() -> new FictionalProviders.NoApprovedAudio().narrate(null)).isInstanceOf(ProviderUnavailableException.class);
    }
}

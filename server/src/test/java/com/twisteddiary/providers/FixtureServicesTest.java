package com.twisteddiary.providers;

import static org.assertj.core.api.Assertions.*;

import com.twisteddiary.config.OperationRegistry;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.Translator;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class FixtureServicesTest {
    private static final Transcriber.Request AUDIO = new Transcriber.Request(new byte[0], Transcriber.Mode.CODEMIX);
    private static final Translator.Request TEXT = new Translator.Request("A fictional line.", Language.EN_IN, Language.HI_IN);
    @Test void transcriptPreservesLiteralWriterControlLikeWordsAndWhitespace() {
        String literal = "  <whisper> is literal. [SIGH]\nI did not send it.\tमैंने नहीं भेजा।\r  ";
        var service = new FixtureServices(request -> new Transcriber.Response(literal, null), request -> new Translator.Response("काल्पनिक।"), new OperationRegistry());
        assertThat(service.transcribe(UUID.randomUUID(), AUDIO).transcript()).isEqualTo(literal);
    }
    @Test void malformedTranscriptOrLanguageNeverLeaksAsAUsableResult() {
        for (Transcriber.Response response : new Transcriber.Response[]{null, new Transcriber.Response("", null),
                new Transcriber.Response("SYNTHETIC_PRIVATE_MARKER\u0000", null), new Transcriber.Response("\uD800", null),
                new Transcriber.Response("x".repeat(8001), null), new Transcriber.Response("A line.", "unknown")}) {
            var service = new FixtureServices(request -> response, request -> new Translator.Response("काल्पनिक।"), new OperationRegistry());
            assertThatThrownBy(() -> service.transcribe(UUID.randomUUID(), AUDIO)).isInstanceOfSatisfying(StoryFailure.class, failure -> {
                assertThat(failure.status()).isEqualTo(502); assertThat(failure.code()).isEqualTo("INVALID_PROVIDER_RESPONSE");
                assertThat(failure.getMessage()).doesNotContain("SYNTHETIC_PRIVATE_MARKER");
            });
        }
    }
    @Test void allUnsafeControlsAreRejectedWhileCodePointLimitAllowsAstralCharacters() {
        for (int code = 0; code <= 127; code++) {
            if ((code >= 32 && code != 127) || code == 9 || code == 10 || code == 13) continue;
            String unsafe = "A fixture" + (char)code;
            var service = new FixtureServices(request -> new Transcriber.Response(unsafe, null), request -> new Translator.Response("काल्पनिक।"), new OperationRegistry());
            assertThatThrownBy(() -> service.transcribe(UUID.randomUUID(), AUDIO)).isInstanceOf(StoryFailure.class);
        }
        String boundary = "😀".repeat(8000);
        var service = new FixtureServices(request -> new Transcriber.Response(boundary, "en-IN"), request -> new Translator.Response("काल्पनिक।"), new OperationRegistry());
        assertThat(service.transcribe(UUID.randomUUID(), AUDIO).transcript()).isEqualTo(boundary);
    }
    @Test void malformedGeneratedTranslationNeverReplacesReadableSourceText() {
        for (String text : new String[]{null, " ", "<whisper>कहानी।", "[SIGH] कहानी।", "कहानी\u0000", "\uDC00", "x".repeat(4001)}) {
            var service = new FixtureServices(request -> new Transcriber.Response("A fixture.", null), request -> new Translator.Response(text), new OperationRegistry());
            assertThatThrownBy(() -> service.translate(UUID.randomUUID(), TEXT))
                    .isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(502));
        }
    }
    @Test void duplicateActionNeverCallsEitherProviderAgain() {
        AtomicInteger calls = new AtomicInteger();
        var service = new FixtureServices(request -> { calls.incrementAndGet(); return new Transcriber.Response("A fixture.", null); },
                request -> { calls.incrementAndGet(); return new Translator.Response("काल्पनिक।"); }, new OperationRegistry());
        UUID action = UUID.randomUUID(); service.transcribe(action, AUDIO);
        assertThatThrownBy(() -> service.translate(action, TEXT)).isInstanceOfSatisfying(StoryFailure.class, failure -> assertThat(failure.status()).isEqualTo(409));
        assertThat(calls).hasValue(1);
    }
    @Test void currentFixedStoryScenesHaveExactPairedTranslationsInBothDirections() {
        var story = new FictionalProviders.Story(); var translator = new FictionalProviders.Translation();
        for (var style : com.twisteddiary.story.StoryContracts.Style.values()) {
            String en = story.generate(new com.twisteddiary.story.StoryContracts.Request("Fictional.", style, Language.EN_IN, null)).scene();
            String hi = story.generate(new com.twisteddiary.story.StoryContracts.Request("Fictional.", style, Language.HI_IN, null)).scene();
            assertThat(translator.translate(new Translator.Request(en, Language.EN_IN, Language.HI_IN)).text()).isEqualTo(hi);
            assertThat(translator.translate(new Translator.Request(hi, Language.HI_IN, Language.EN_IN)).text()).isEqualTo(en);
        }
    }
}

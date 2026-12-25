package com.twisteddiary.providers;

import com.twisteddiary.config.OperationRegistry;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.text.PlainText;
import com.twisteddiary.translation.TranslationValidator;
import com.twisteddiary.translation.Translator;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Transient fixture-only processing. Never retains a clip, passage or response. */
@Service
public final class FixtureServices {
    private final Transcriber transcriber;
    private final Translator translator;
    private final OperationRegistry operations;
    public FixtureServices(Transcriber transcriber, Translator translator, OperationRegistry operations) {
        this.transcriber = transcriber; this.translator = translator; this.operations = operations;
    }
    public Transcriber.Response transcribe(UUID operation, Transcriber.Request request) {
        operations.claim(operation);
        try {
            var result = transcriber.transcribe(request);
            if (result == null || !PlainText.valid(result.transcript(), 8000)
                    || (result.detectedLanguage() != null && !Set.of("en-IN", "hi-IN").contains(result.detectedLanguage()))) throw invalid();
            return result;
        } catch (ProviderUnavailableException ignored) { throw unavailable(); }
    }
    public Translator.Response translate(UUID operation, Translator.Request request) {
        operations.claim(operation);
        try {
            var result = translator.translate(request);
            if (result == null) throw invalid();
            return new Translator.Response(TranslationValidator.clean(result.text(), 4000, true));
        } catch (ProviderUnavailableException ignored) { throw unavailable(); }
    }
    private static StoryFailure unavailable() { return new StoryFailure(503, "FIXTURE_UNAVAILABLE", false); }
    private static StoryFailure invalid() { return new StoryFailure(502, "INVALID_PROVIDER_RESPONSE", false); }
}

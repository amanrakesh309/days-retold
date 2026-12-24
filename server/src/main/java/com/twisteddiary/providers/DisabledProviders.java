package com.twisteddiary.providers;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;

/** No network dependencies. Live adapters and their authorisation gates belong to P4. */
public final class DisabledProviders {
    private DisabledProviders() {}
    public static final class Story implements StoryGenerator {
        @Override public StoryContracts.Response generate(StoryContracts.Request request) { throw new ProviderUnavailableException(); }
    }
    public static final class Transcription implements Transcriber {
        @Override public Response transcribe(Request request) { throw new ProviderUnavailableException(); }
    }
    public static final class Translation implements Translator {
        @Override public Response translate(Request request) { throw new ProviderUnavailableException(); }
    }
    public static final class Narration implements Narrator {
        @Override public Clip narrate(Request request) { throw new ProviderUnavailableException(); }
    }
}

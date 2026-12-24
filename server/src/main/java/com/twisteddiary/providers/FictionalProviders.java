package com.twisteddiary.providers;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;
import java.util.List;

/** Deterministic fictional examples only; they are not exposed as processing of personal text. */
public final class FictionalProviders {
    private FictionalProviders() {}

    public static final class Story implements StoryGenerator {
        @Override public StoryContracts.Response generate(StoryContracts.Request request) {
            if (request.style() == StoryContracts.Style.COMEDY) {
                return new StoryContracts.Response("A Capacity Crowd",
                        "The writer's first reading drew a capacity crowd. The kitchen had one spare chair.", List.of(), null);
            }
            return new StoryContracts.Response("A Knock in Reply",
                    "The Architect slipped a story under the Blue Door. Halfway down the stairs, a knock came from the other side. Then another.",
                    List.of(new StoryContracts.Cue(2, StoryContracts.Emotion.WHISPER, null)),
                    new StoryContracts.Proposal(null, null,
                            new StoryContracts.Fact(StoryContracts.FactKind.OBJECT, "Letter", "A story was sent under the door."),
                            "The Architect sent a story and heard two knocks.", "Who answered?"));
        }
    }

    public static final class Transcription implements Transcriber {
        @Override public Response transcribe(Request request) {
            return new Response("Aaj Sthira ke teen tests chale. Do pass hue. Teesra abhi fix nahi hua.", null);
        }
    }

    public static final class Translation implements Translator {
        @Override public Response translate(Request request) {
            String en = "The Blue Door... it knocked back.";
            String hi = "नीले दरवाज़े ने... जवाब में दस्तक दी।";
            if (request.sourceLanguage() == StoryContracts.Language.EN_IN
                    && request.targetLanguage() == StoryContracts.Language.HI_IN && en.equals(request.text())) return new Response(hi);
            if (request.sourceLanguage() == StoryContracts.Language.HI_IN
                    && request.targetLanguage() == StoryContracts.Language.EN_IN && hi.equals(request.text())) return new Response(en);
            throw new ProviderUnavailableException();
        }
    }

    public static final class NoApprovedAudio implements Narrator {
        @Override public Clip narrate(Request request) { throw new ProviderUnavailableException(); }
    }
}

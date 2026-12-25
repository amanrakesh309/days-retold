package com.twisteddiary.providers;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryGenerator;
import com.twisteddiary.translation.Translator;
import java.util.List;

/** Deterministic fictional examples only; response metadata always identifies them as fixtures. */
public final class FictionalProviders {
    private FictionalProviders() {}

    public static final class Story implements StoryGenerator {
        @Override public StoryContracts.Response generate(StoryContracts.Request request) {
            var prepared=FictionalBookExamples.match(request);
            if (prepared!=null) return prepared;
            boolean hindi = request.language() == StoryContracts.Language.HI_IN;
            if (request.style() == StoryContracts.Style.COMEDY) {
                return new StoryContracts.Response(hindi ? "एक छोटी जीत" : "A Small Victory",
                        hindi ? "लेखक ने दिन का काम पूरा किया। सूची ने तुरंत एक और काम पेश कर दिया।" :
                        "The writer completed the day's task. The list promptly offered another one.", List.of(), null);
            }
            return new StoryContracts.Response(hindi ? "सफ़र की शुरुआत" : "A Beginning",
                    hindi ? "यात्री ने शाम की रोशनी में पहला कदम रखा। एक छोटा विचार रास्ते का दीप बन गया। आगे की कहानी अभी लिखी जानी थी।" :
                    "The Traveller took a first step into the evening light. A small idea became a lantern for the road. The next page was still unwritten.",
                    List.of(new StoryContracts.Cue(2, StoryContracts.Emotion.WHISPER, null)),
                    new StoryContracts.Proposal(hindi ? "अनलिखे रास्ते" : "Unwritten Roads", hindi ? "यात्री" : "The Traveller", null,
                            hindi ? "यात्री ने सफ़र शुरू किया।" : "The Traveller began a journey.", null));
        }
    }

    public static final class Transcription implements Transcriber {
        @Override public Response transcribe(Request request) {
            return new Response(ServiceExamples.BUNDLED.transcript, null);
        }
    }

    public static final class Translation implements Translator {
        @Override public Response translate(Request request) {
            for (var pair : ServiceExamples.BUNDLED.translations) {
                if (request.sourceLanguage() == StoryContracts.Language.EN_IN
                        && request.targetLanguage() == StoryContracts.Language.HI_IN && pair.en().equals(request.text())) return new Response(pair.hi());
                if (request.sourceLanguage() == StoryContracts.Language.HI_IN
                        && request.targetLanguage() == StoryContracts.Language.EN_IN && pair.hi().equals(request.text())) return new Response(pair.en());
            }
            throw new ProviderUnavailableException();
        }
    }

    public static final class NoApprovedAudio implements Narrator {
        @Override public Clip narrate(Request request) { throw new ProviderUnavailableException(); }
    }
}

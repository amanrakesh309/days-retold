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
            var required = request.context() == null ? null : request.context().requiredDetail();
            if (prepared!=null && (required == null || prepared.proposal().detail() != null
                    && prepared.proposal().detail().kind() == required.kind()
                    && prepared.proposal().detail().name().equals(required.name())
                    && prepared.scene().contains(required.name()))) return prepared;
            boolean hindi = request.language() == StoryContracts.Language.HI_IN;
            if (request.style() == StoryContracts.Style.COMEDY) {
                return new StoryContracts.Response(hindi ? "एक छोटी जीत" : "A Small Victory",
                        hindi ? "लेखक ने दिन का काम पूरा किया। सूची ने तुरंत एक और काम पेश कर दिया।" :
                        "The writer completed the day's task. The list promptly offered another one.", List.of(), null);
            }
            if (required != null) {
                String approvedAlias = request.context().alias();
                String actor = approvedAlias != null ? approvedAlias : hindi ? "यात्री" : "The Traveller";
                String scene;
                String fact;
                String recap;
                switch (required.kind()) {
                    case PLACE -> {
                        scene = hindi ? "काल्पनिक उदाहरण: " + actor + " " + required.name() + " पर खड़ा था। यह शहर का एक मार्ग था, जिसके प्रवेश पर पत्थर की चौखट थी।"
                                : "Fictional example: " + actor + " stood at " + required.name() + ", a passage in the city. A stone threshold marked its entrance.";
                        fact = hindi ? "इसके प्रवेश पर पत्थर की चौखट थी।" : "A stone threshold marked its entrance.";
                        recap = hindi ? actor + " " + required.name() + " के प्रवेश तक पहुँचा।" : actor + " reached " + required.name() + " in the city.";
                    }
                    case PERSON -> {
                        scene = hindi ? "काल्पनिक उदाहरण: " + actor + " की मुलाकात " + required.name() + " नाम के एक यात्री से हुई। दोनों ने रास्ते के किनारे एक-दूसरे का अभिवादन किया।"
                                : "Fictional example: " + actor + " met " + required.name() + ", a fellow traveller. They exchanged a greeting beside the road.";
                        fact = hindi ? "रास्ते के किनारे दूसरे यात्री का अभिवादन किया।" : "A fellow traveller exchanged a greeting beside the road.";
                        recap = hindi ? actor + " ने " + required.name() + " का अभिवादन किया।" : actor + " greeted " + required.name() + " beside the road.";
                    }
                    case OBJECT -> {
                        scene = hindi ? "काल्पनिक उदाहरण: " + actor + " ने " + required.name() + " को हाथ में लिया। यह एक छोटी निशानी थी, जिसकी चिकनी सतह शाम की रोशनी में चमकी।"
                                : "Fictional example: " + actor + " held " + required.name() + ", a small token. Its smooth surface caught the evening light.";
                        fact = hindi ? "इसकी चिकनी सतह शाम की रोशनी में चमकी।" : "Its smooth surface caught the evening light.";
                        recap = hindi ? actor + " ने " + required.name() + " को हाथ में लिया।" : actor + " held " + required.name() + " in the evening light.";
                    }
                    default -> throw new IllegalStateException("The fictional detail kind is unavailable.");
                }
                if (request.context().recap() != null && !request.context().recap().isBlank()) {
                    String nextAction = switch (required.kind()) {
                        case PLACE -> hindi ? actor + " ने चौखट पार की।" : actor + " crossed the threshold.";
                        case PERSON -> hindi ? actor + " अभिवादन के बाद आगे बढ़ा।" : actor + " continued along the road after the greeting.";
                        case OBJECT -> hindi ? actor + " ने निशानी को पलटकर देखा।" : actor + " turned the token over in the evening light.";
                    };
                    scene += " " + nextAction;
                    recap = nextAction;
                }
                return new StoryContracts.Response(hindi ? "काल्पनिक विवरण" : "A Fictional Detail",
                        scene, List.of(), new StoryContracts.Proposal(approvedAlias == null ? hindi ? "अनलिखे रास्ते" : "Unwritten Roads" : null,
                                approvedAlias == null ? actor : null, new StoryContracts.Fact(required.kind(), required.name(), fact), recap, null));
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
            String title = request.title() == null ? null : paired(request.title(), request);
            return new Response(paired(request.text(), request), title);
        }
        private String paired(String text, Request request) {
            for (var pair : ServiceExamples.BUNDLED.translations) {
                if (request.sourceLanguage() == StoryContracts.Language.EN_IN
                        && request.targetLanguage() == StoryContracts.Language.HI_IN && pair.en().equals(text) && matchingNames(text, pair.hi(), request)) return pair.hi();
                if (request.sourceLanguage() == StoryContracts.Language.HI_IN
                        && request.targetLanguage() == StoryContracts.Language.EN_IN && pair.hi().equals(text) && matchingNames(text, pair.en(), request)) return pair.en();
            }
            throw new ProviderUnavailableException();
        }
        private boolean matchingNames(String source, String target, Request request) {
            return request.preserveNames() == null || request.preserveNames().stream().allMatch(name -> source.contains(name) == target.contains(name));
        }
    }

    public static final class NoApprovedAudio implements Narrator {
        @Override public Clip narrate(Request request) { throw new ProviderUnavailableException(); }
    }
}

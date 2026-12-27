package com.twisteddiary.api;

import com.twisteddiary.config.BulbulFoundation;
import com.twisteddiary.config.RuntimeMode;
import com.twisteddiary.access.OperatorAccess;
import com.twisteddiary.access.PaidProcessing;
import com.twisteddiary.access.ProcessingMode;
import com.twisteddiary.budget.Service;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public final class FoundationController {
    private final RuntimeMode runtime;
    private final BulbulFoundation bulbul;
    private final OperatorAccess operator;
    private final PaidProcessing paid;
    private final ProcessingMode processingMode;

    public FoundationController(RuntimeMode runtime, BulbulFoundation bulbul, OperatorAccess operator, PaidProcessing paid, ProcessingMode processingMode) {
        this.runtime = runtime;
        this.bulbul = bulbul;
        this.operator = operator;
        this.paid=paid; this.processingMode=processingMode;
    }

    public record Health(String status) {}

    @GetMapping("/health")
    public Health health() { return new Health("UP"); }

    @GetMapping("/capabilities")
    public Capabilities capabilities(CsrfToken csrf, Authentication authentication) {
        boolean active=runtime.profile().equals("sarvam") && OperatorAccess.authenticated(authentication) && paid.available();
        boolean storyActive=active && paid.supports(Service.STORY), narrationActive=active && paid.supports(Service.NARRATION) && !paid.voices().isEmpty();
        String provider = storyActive?"sarvam":switch (runtime.profile()) { case "mock" -> "fixture"; case "local" -> "ollama"; default -> "disabled"; };
        String model = switch (runtime.profile()) { case "mock" -> "fixture-v1"; case "local" -> "qwen3:8b"; default -> "sarvam-105b"; };
        var voices=narrationActive?paid.voices().stream().sorted(java.util.Comparator.comparing(v->v.speaker()+v.language().name()))
                .map(v->new Capabilities.Voice(v.speaker(),v.speaker(),v.language()==com.twisteddiary.story.StoryContracts.Language.EN_IN?"en-IN":"hi-IN")).toList():List.<Capabilities.Voice>of();
        String defaultVoice=voices.isEmpty()?null:voices.getFirst().id();
        var operations=new java.util.ArrayList<String>();
        if(active) {if(storyActive)operations.add("stories");if(paid.supports(Service.TRANSCRIPTION))operations.add("transcriptions");if(paid.supports(Service.TRANSLATION))operations.add("translations");if(narrationActive)operations.add("narrations");}
        return new Capabilities(1, runtime.profile(), processingMode.current(), runtime.profile().equals("sarvam") ? List.copyOf(operations) : List.of("stories", "transcriptions", "translations"), List.of("en-IN", "hi-IN"),
                csrf.getToken(), new Capabilities.Story(provider, model, storyActive || !runtime.profile().equals("sarvam")),
                new Capabilities.Narration(bulbul.capabilitiesVersion(), narrationActive?paid.narrationModel():bulbul.model(), narrationActive, true,
                        narrationActive && paid.directionEnabled(), bulbul.rulesVersion(), narrationActive?(paid.codec().equals("audio/wav")?"wav":"mp3"):null, bulbul.maxPartCharacters(), bulbul.maxParts(),
                        voices, new Capabilities.Defaults(defaultVoice, defaultVoice), narrationActive?"sarvam":"disabled", false),
                new Capabilities.Access(operator.available(), OperatorAccess.authenticated(authentication)));
    }
}

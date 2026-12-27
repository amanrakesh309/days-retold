package com.twisteddiary.story;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Application shapes; HTTP operations and model-boundary validation arrive in P2. */
public final class StoryContracts {
    private StoryContracts() {}
    public enum Style { @JsonProperty("fantasy") FANTASY, @JsonProperty("comedy") COMEDY }
    public enum Language { @JsonProperty("en-IN") EN_IN, @JsonProperty("hi-IN") HI_IN }
    public enum FactKind { @JsonProperty("person") PERSON, @JsonProperty("place") PLACE, @JsonProperty("object") OBJECT }
    public enum Emotion {
        @JsonProperty("happy") HAPPY, @JsonProperty("sad") SAD, @JsonProperty("angry") ANGRY,
        @JsonProperty("fear") FEAR, @JsonProperty("confused") CONFUSED, @JsonProperty("lust") LUST,
        @JsonProperty("whisper") WHISPER, @JsonProperty("shout") SHOUT
    }
    public enum Sound { LAUGH, CRY, SIGH, COUGH }
    public record Fact(@NotNull FactKind kind, @NotBlank @Size(max=80) String name, @NotBlank @Size(max=160) String fact) {}
    public record RequiredDetail(@NotNull FactKind kind, @NotBlank @Size(max=80) String name) {}
    public record Context(@NotBlank @Size(max=240) String setting, @Size(max=80) String alias,
            @Size(max=3) List<Fact> facts, @Size(max=240) String recap, @Size(max=160) String thread,
            @Size(max=80) String nameHint, RequiredDetail requiredDetail) {
        public Context(String setting, String alias, List<Fact> facts, String recap, String thread, String nameHint) {
            this(setting, alias, facts, recap, thread, nameHint, null);
        }
    }
    public record Request(@NotBlank @Size(max=2000) String excerpt, @NotNull Style style,
            @NotNull Language language, Context context) {}
    public record Cue(int sentence, Emotion emotion, Sound soundAfter) {}
    public record Proposal(String bookTitle, String alias, Fact detail, String recap, String thread) {}
    public record Response(String title, String scene, List<Cue> cues, Proposal proposal) {}
}

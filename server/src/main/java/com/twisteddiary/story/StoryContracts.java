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
    public enum Language {
        @JsonProperty("en-IN") EN_IN("en-IN","Indian English",Character.UnicodeScript.LATIN),
        @JsonProperty("hi-IN") HI_IN("hi-IN","Hindi in Devanagari",Character.UnicodeScript.DEVANAGARI),
        @JsonProperty("bn-IN") BN_IN("bn-IN","Bengali in Bengali script",Character.UnicodeScript.BENGALI),
        @JsonProperty("gu-IN") GU_IN("gu-IN","Gujarati in Gujarati script",Character.UnicodeScript.GUJARATI),
        @JsonProperty("kn-IN") KN_IN("kn-IN","Kannada in Kannada script",Character.UnicodeScript.KANNADA),
        @JsonProperty("ml-IN") ML_IN("ml-IN","Malayalam in Malayalam script",Character.UnicodeScript.MALAYALAM),
        @JsonProperty("mr-IN") MR_IN("mr-IN","Marathi in Devanagari",Character.UnicodeScript.DEVANAGARI),
        @JsonProperty("od-IN") OD_IN("od-IN","Odia in Odia script",Character.UnicodeScript.ORIYA),
        @JsonProperty("pa-IN") PA_IN("pa-IN","Punjabi in Gurmukhi",Character.UnicodeScript.GURMUKHI),
        @JsonProperty("ta-IN") TA_IN("ta-IN","Tamil in Tamil script",Character.UnicodeScript.TAMIL),
        @JsonProperty("te-IN") TE_IN("te-IN","Telugu in Telugu script",Character.UnicodeScript.TELUGU);
        private final String code, instruction; private final Character.UnicodeScript script;
        Language(String code,String instruction,Character.UnicodeScript script){this.code=code;this.instruction=instruction;this.script=script;}
        public String code(){return code;} public String instruction(){return instruction;} public Character.UnicodeScript script(){return script;}
    }
    public enum FactKind { @JsonProperty("person") PERSON, @JsonProperty("place") PLACE, @JsonProperty("object") OBJECT }
    public enum Emotion {
        @JsonProperty("happy") HAPPY, @JsonProperty("sad") SAD, @JsonProperty("angry") ANGRY,
        @JsonProperty("fear") FEAR, @JsonProperty("confused") CONFUSED, @JsonProperty("lust") LUST,
        @JsonProperty("whisper") WHISPER, @JsonProperty("shout") SHOUT
    }
    public enum Sound { LAUGH, CRY, SIGH, COUGH }
    public record Fact(@NotNull FactKind kind, @NotBlank @Size(max=80) String name, @NotBlank @Size(max=160) String fact) {}
    public record RequiredDetail(@NotNull FactKind kind, @NotBlank @Size(max=80) String name) {}
    public record RecentChapter(String title, String opening) {}
    public record Context(@NotBlank @Size(max=500) String setting, @Size(max=80) String alias,
            @Size(max=3) List<Fact> facts, @Size(max=240) String recap, @Size(max=160) String thread,
            @Size(max=80) String nameHint, RequiredDetail requiredDetail,
            List<RecentChapter> recentChapters, List<String> resolvedThreads, @Size(max=160) String lastSceneEnding) {
        public Context(String setting, String alias, List<Fact> facts, String recap, String thread, String nameHint, RequiredDetail requiredDetail,
                List<RecentChapter> recentChapters, List<String> resolvedThreads) {
            this(setting, alias, facts, recap, thread, nameHint, requiredDetail, recentChapters, resolvedThreads, null);
        }
        public Context(String setting, String alias, List<Fact> facts, String recap, String thread, String nameHint, RequiredDetail requiredDetail) {
            this(setting, alias, facts, recap, thread, nameHint, requiredDetail, null, null);
        }
        public Context(String setting, String alias, List<Fact> facts, String recap, String thread, String nameHint) {
            this(setting, alias, facts, recap, thread, nameHint, null);
        }
    }
    public record Request(@NotBlank @Size(max=2000) String excerpt, @NotNull Style style,
            @NotNull Language language, Context context) {}
    public record Cue(int sentence, Emotion emotion, Sound soundAfter) {}
    public record Proposal(String bookTitle, String alias, Fact detail, String recap, String thread, boolean resolvesPreviousThread) {
        public Proposal(String bookTitle, String alias, Fact detail, String recap, String thread) {
            this(bookTitle, alias, detail, recap, thread, false);
        }
    }
    public record Response(String title, String scene, List<Cue> cues, Proposal proposal) {}
}

package com.twisteddiary.speech;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

class NarrationPlannerTest {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private JsonNode golden() throws Exception {
        Path path = Path.of("fixtures/narration-planner-v1.json");
        if (!Files.exists(path)) path = Path.of("../fixtures/narration-planner-v1.json");
        return JSON.readTree(Files.readString(path));
    }
    @Test void sharedSentenceCasesPreserveEveryCharacter() throws Exception {
        for (var item : golden().get("sentenceCases")) {
            var expected = new java.util.ArrayList<String>();
            for (var sentence : item.get("sentences")) expected.add(sentence.asString());
            assertThat(NarrationPlanner.splitSentences(item.get("text").asString())).as(item.get("id").asString()).isEqualTo(expected);
        }
    }
    @Test void keepsCompleteAscendingAllowedCues() {
        var cues = List.of(new NarrationPlanner.Cue(0, "angry", "CRY"), new NarrationPlanner.Cue(1, null, null));
        assertThat(NarrationPlanner.validateCues("One knock. Then another.", cues)).isEqualTo(cues);
    }
    @Test void dropsInvalidEntireSet() {
        var valid = new NarrationPlanner.Cue(0, "whisper", null);
        for (var cues : List.of(List.of(valid, valid), List.of(new NarrationPlanner.Cue(2, null, null)),
                List.of(new NarrationPlanner.Cue(0, "dance", null)), List.of(new NarrationPlanner.Cue(0, null, "HISS")),
                List.of(new NarrationPlanner.Cue(1, null, null), valid))) {
            assertThat(NarrationPlanner.validateCues("One knock. Then another.", cues)).isEmpty();
        }
    }
    @Test void ambiguousBoundariesFallBackToPlain() {
        assertThat(NarrationPlanner.validateCues("Dr. Noor waited. It opened.", List.of(new NarrationPlanner.Cue(0,"whisper",null)))).isEmpty();
    }
    @Test void sharedCompleteScriptPlans() throws Exception {
        for (var item : golden().get("planCases")) {
            var cues = new java.util.ArrayList<NarrationPlanner.Cue>();
            for (var cue : item.get("cues")) cues.add(new NarrationPlanner.Cue(cue.get("sentence").asInt(),
                    cue.get("emotion").isNull() ? null : cue.get("emotion").asString(),
                    cue.get("soundAfter").isNull() ? null : cue.get("soundAfter").asString()));
            if (item.has("error")) {
                assertThatThrownBy(() -> NarrationPlanner.plan(item.get("text").asString(), cues, item.get("delivery").asString(), item.get("rulesVersion").asInt()))
                        .as(item.get("id").asString()).isInstanceOf(NarrationPlanner.PlanException.class)
                        .extracting("code").isEqualTo(item.get("error").asString());
            } else {
                var plan = NarrationPlanner.plan(item.get("text").asString(), cues, item.get("delivery").asString(), item.get("rulesVersion").asInt());
                assertThat(plan.delivery()).as(item.get("id").asString()).isEqualTo(item.get("effectiveDelivery").asString());
                assertThat(plan.parts().size()).as(item.get("id").asString()).isEqualTo(item.get("parts").size());
                StringBuilder original = new StringBuilder();
                for (int index = 0; index < plan.parts().size(); index++) {
                    var part = plan.parts().get(index);
                    var expected = item.get("parts").get(index);
                    assertThat(part.text()).as(item.get("id").asString()).isEqualTo(expected.get("text").asString());
                    assertThat(part.finalScript()).isEqualTo(expected.get("finalScript").asString());
                    assertThat(part.emotion()).isEqualTo(expected.get("emotion").isNull() ? null : expected.get("emotion").asString());
                    assertThat(part.soundAfter()).isEqualTo(expected.get("soundAfter").isNull() ? null : expected.get("soundAfter").asString());
                    assertThat(part.finalScript().length()).isLessThanOrEqualTo(500);
                    assertThat(part.finalScript().codePointCount(0, part.finalScript().length())).isLessThanOrEqualTo(500);
                    original.append(part.text());
                }
                assertThat(original.toString()).isEqualTo(item.get("text").asString());
            }
        }
    }
}

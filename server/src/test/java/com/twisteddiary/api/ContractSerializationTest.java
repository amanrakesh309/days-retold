package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.story.StoryContracts;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ContractSerializationTest {
    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test void requestEnumsUseTheSharedWireContract() {
        var request = new Narrator.Request(UUID.fromString("965309f1-531a-4b66-8f64-f2223001e8f2"),
                0, 1, StoryContracts.Language.EN_IN, "rustom_en_suspense", Narrator.Delivery.DIRECTED,
                "The Blue Door... it knocked back.", StoryContracts.Emotion.WHISPER, null, 1);
        var json = mapper.readTree(mapper.writeValueAsString(request));
        assertThat(json.get("delivery").asString()).isEqualTo("directed");
        assertThat(json.get("language").asString()).isEqualTo("en-IN");
        assertThat(json.get("emotion").asString()).isEqualTo("whisper");
        assertThat(mapper.writeValueAsString(Narrator.Delivery.PLAIN)).isEqualTo("\"plain\"");
        assertThat(mapper.writeValueAsString(Transcriber.Mode.CODEMIX)).isEqualTo("\"codemix\"");
        assertThat(mapper.writeValueAsString(Transcriber.Mode.TRANSCRIBE)).isEqualTo("\"transcribe\"");
        assertThat(mapper.writeValueAsString(StoryContracts.Style.FANTASY)).isEqualTo("\"fantasy\"");
        assertThat(mapper.writeValueAsString(StoryContracts.Sound.SIGH)).isEqualTo("\"SIGH\"");
    }
}

package com.twisteddiary.speech;

import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryContracts.Emotion;
import com.twisteddiary.story.StoryContracts.Sound;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.UUID;

public interface Narrator {
    enum Delivery { @JsonProperty("plain") PLAIN, @JsonProperty("directed") DIRECTED }
    record Request(UUID playbackId, int partIndex, int partCount, Language language, String voiceId,
            Delivery delivery, String text, Emotion emotion, Sound soundAfter, int rulesVersion) {}
    record Clip(byte[] bytes, String contentType, String provider, String model, String warning) {
        public Clip(byte[] bytes, String contentType, String provider, String model) {
            this(bytes, contentType, provider, model, null);
        }
    }
    Clip narrate(Request request);
}

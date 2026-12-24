package com.twisteddiary.speech;

import com.fasterxml.jackson.annotation.JsonProperty;

public interface Transcriber {
    enum Mode { @JsonProperty("transcribe") TRANSCRIBE, @JsonProperty("codemix") CODEMIX }
    record Request(byte[] wav, Mode mode) {}
    record Response(String transcript, String detectedLanguage) {}
    Response transcribe(Request request);
}

package com.twisteddiary.speech;

import com.fasterxml.jackson.annotation.JsonProperty;

public interface Transcriber {
    enum Mode { @JsonProperty("transcribe") TRANSCRIBE, @JsonProperty("codemix") CODEMIX }
    record Request(byte[] wav, Mode mode, String languageCode) {
        public Request(byte[] wav, Mode mode){this(wav,mode,"unknown");}
    }
    record Response(String transcript, String detectedLanguage) {}
    Response transcribe(Request request);
}

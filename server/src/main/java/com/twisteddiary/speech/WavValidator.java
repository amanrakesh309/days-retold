package com.twisteddiary.speech;

import com.twisteddiary.story.StoryFailure;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;

/** The browser prepares this canonical PCM shape; container bytes are never renamed or repaired. */
public final class WavValidator {
    public static final int MAX_BYTES = 960044;
    private WavValidator() {}
    public static void validate(byte[] wav) {
        if (wav.length > MAX_BYTES) throw new StoryFailure(413, "REQUEST_TOO_LARGE", false);
        if (wav.length < 46 || (wav.length - 44) % 2 != 0) throw invalid();
        ByteBuffer data = ByteBuffer.wrap(wav).order(ByteOrder.LITTLE_ENDIAN);
        if (!chunk(wav, 0, "RIFF") || !chunk(wav, 8, "WAVE") || !chunk(wav, 12, "fmt ") || !chunk(wav, 36, "data")
                || Integer.toUnsignedLong(data.getInt(4)) != wav.length - 8L
                || data.getInt(16) != 16 || data.getShort(20) != 1 || data.getShort(22) != 1
                || data.getInt(24) != 16000 || data.getInt(28) != 32000
                || data.getShort(32) != 2 || data.getShort(34) != 16
                || Integer.toUnsignedLong(data.getInt(40)) != wav.length - 44L) throw invalid();
    }
    private static boolean chunk(byte[] bytes, int offset, String expected) {
        byte[] signature = expected.getBytes(StandardCharsets.US_ASCII);
        for (int index = 0; index < signature.length; index++) if (bytes[offset + index] != signature[index]) return false;
        return true;
    }
    private static StoryFailure invalid() { return new StoryFailure(422, "INVALID_AUDIO", false); }
}

package com.twisteddiary.providers.sarvam;

import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.NarrationRequestValidator;
import java.io.ByteArrayInputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import javax.sound.sampled.AudioFormat;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import javax.sound.sampled.UnsupportedAudioFileException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** One finished clip per invocation. Flash is an explicit plain alternative, never a fallback. */
final class SarvamNarrator implements Narrator {
    private static final int MAX_AUDIO = 5 * 1024 * 1024;
    private final SarvamTransport transport;
    private final Set<SarvamRehearsal.VoicePair> voices;
    private final String model;
    SarvamNarrator(SarvamTransport transport, Set<SarvamRehearsal.VoicePair> voices, String model) {
        this.transport = transport; this.voices = voices; this.model = model;
    }
    @Override public Clip narrate(Request request) {
        String script = NarrationRequestValidator.validate(request, voices, model);
        boolean pro = model.equals("bulbul:v4-pro");
        String codec = pro ? "wav" : "mp3";
        byte[] payload = JsonMapper.builder().build().writeValueAsBytes(Map.of("model", model, "speaker", request.voiceId(),
                "language_code", SarvamPrompt.language(request.language()), "text", script, "output_audio_codec", codec));
        var result = transport.post("/text-to-speech", payload, "application/json", 8 * 1024 * 1024);
        var audios = result.get("audios");
        if (audios == null || !audios.isArray() || audios.size() != 1 || !audios.get(0).isString()) throw SarvamTransport.invalid();
        String encoded = audios.get(0).stringValue();
        if (encoded.isEmpty() || encoded.length() > ((MAX_AUDIO + 2L) / 3L) * 4L) throw SarvamTransport.invalid();
        byte[] bytes;
        try { bytes = Base64.getDecoder().decode(encoded); }
        catch (IllegalArgumentException ignored) { throw SarvamTransport.invalid(); }
        if (bytes.length == 0 || bytes.length > MAX_AUDIO) throw SarvamTransport.invalid();
        decode(bytes, codec);
        return new Clip(bytes, pro ? "audio/wav" : "audio/mpeg", "sarvam", model, warning(result.get("warnings")));
    }
    private static void decode(byte[] bytes, String codec) {
        if (codec.equals("wav")) {
            if (bytes.length < 46 || !new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
                    || !new String(bytes, 8, 4, StandardCharsets.US_ASCII).equals("WAVE")
                    || Integer.toUnsignedLong(ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).getInt(4)) != bytes.length - 8L)
                throw SarvamTransport.invalid();
        } else {
            boolean id3 = bytes.length >= 10 && bytes[0] == 'I' && bytes[1] == 'D' && bytes[2] == '3';
            boolean frame = bytes.length >= 4 && (bytes[0] & 255) == 255 && (bytes[1] & 224) == 224;
            if (!id3 && !frame) throw SarvamTransport.invalid();
        }
        try (var stream = AudioSystem.getAudioInputStream(new ByteArrayInputStream(bytes))) {
            AudioFormat format = stream.getFormat();
            if (format.getChannels() < 1 || format.getChannels() > 2 || format.getSampleRate() < 8000 || format.getSampleRate() > 48000)
                throw new ProviderFailure(503, "PROVIDER_AUDIO_UNAVAILABLE", true);
            if (codec.equals("mp3")) {
                AudioFormat pcm = new AudioFormat(AudioFormat.Encoding.PCM_SIGNED, format.getSampleRate(), 16,
                        format.getChannels(), format.getChannels() * 2, format.getSampleRate(), false);
                if (!AudioSystem.isConversionSupported(pcm, format)) throw new ProviderFailure(503, "PROVIDER_AUDIO_UNAVAILABLE", true);
                try (var decoded = AudioSystem.getAudioInputStream(pcm, stream)) { validateDecoded(decoded); }
            } else validateDecoded(stream);
        } catch (UnsupportedAudioFileException ignored) {
            if (codec.equals("mp3")) throw new ProviderFailure(503, "PROVIDER_AUDIO_UNAVAILABLE", true);
            throw SarvamTransport.invalid();
        } catch (ProviderFailure failure) { throw failure; }
        catch (java.io.IOException | RuntimeException ignored) { throw SarvamTransport.invalid(); }
    }
    private static void validateDecoded(AudioInputStream stream) throws java.io.IOException {
        AudioFormat format = stream.getFormat();
        if (format.getFrameSize() < 1 || format.getFrameSize() > 8
                || !(format.getEncoding().equals(AudioFormat.Encoding.PCM_SIGNED) || format.getEncoding().equals(AudioFormat.Encoding.PCM_UNSIGNED)))
            throw new ProviderFailure(503, "PROVIDER_AUDIO_UNAVAILABLE", true);
        byte[] decoded = stream.readNBytes(MAX_AUDIO + 1);
        if (decoded.length == 0 || decoded.length > MAX_AUDIO || decoded.length % format.getFrameSize() != 0
                || (stream.getFrameLength() >= 0 && stream.getFrameLength() * format.getFrameSize() != decoded.length))
            throw SarvamTransport.invalid();
    }
    private static String warning(JsonNode warnings) {
        if (warnings == null || warnings.isNull() || (warnings.isArray() && warnings.isEmpty())) return null;
        if (!warnings.isArray()) return "incomplete-quality-checks";
        boolean adjusted = false;
        for (JsonNode warning : warnings) {
            if (!warning.isString()) return "incomplete-quality-checks";
            String text = warning.stringValue().toLowerCase(Locale.ROOT);
            if (text.contains("quality") || text.contains("incomplete")) return "incomplete-quality-checks";
            if (text.contains("tag") || text.contains("emotion") || text.contains("adjust")) adjusted = true;
            else return "incomplete-quality-checks";
        }
        return adjusted ? "adjusted-direction" : "incomplete-quality-checks";
    }
}

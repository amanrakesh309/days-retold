# Silent MP3 fixture

`silence.mp3` was encoded locally from zero-valued PCM: 44,100 Hz, signed 16-bit little-endian, stereo, 11,025 frames (one quarter second). No microphone, model, protected music or external audio was used. Size: 5,014 bytes. SHA-256: `af4f09a96eb3daea69398c28fdfc0faa96bc7226b213cfb3b6a61e69b29f437f`.

Generation used Java 21 with `jse-spi-mp3:1.1.0`, `jse-api:1.1.0` and `tritonus-share:0.3.7.4` in a temporary classpath. The encoder was used only to create this fixture. The application performs decoding. The encoder's stereo path was used; its mono path failed during the fixture experiment. No clip was listened to or approved for the product.

Reproduction inside a Java program with those libraries:

```java
var pcm = new javax.sound.sampled.AudioFormat(44100, 16, 2, true, false);
byte[] samples = new byte[44100];
var mp3 = java.util.Arrays.stream(javax.sound.sampled.AudioSystem.getAudioFileTypes())
        .filter(type -> type.getExtension().equals("mp3")).findFirst().orElseThrow();
try (var input = new javax.sound.sampled.AudioInputStream(
        new java.io.ByteArrayInputStream(samples), pcm, 11025)) {
    javasound.sampled.Audios.write(input, mp3, java.util.Map.of("vbr", false),
            new java.io.File("silence.mp3"));
}
```

The adapter test serves these bytes through a loopback JSON/base64 stub and performs real bounded MP3-to-PCM conversion before returning the original MP3 bytes. This fixture is test-only and absent from the approved-audio manifest and application sample.

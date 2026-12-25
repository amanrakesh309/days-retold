# Audio codec dependencies

Days Retold uses these unmodified JavaSound libraries for bounded MP3 decoding. They remain separate dependency JARs under `BOOT-INF/lib`. No library source was copied into application Java classes or modified.

| Artifact | License in published metadata | Original source |
| --- | --- | --- |
| `io.github.jseproject:jse-spi-mp3:1.1.0` | LGPL 2.1 | [Maven Central source JAR](https://repo.maven.apache.org/maven2/io/github/jseproject/jse-spi-mp3/1.1.0/jse-spi-mp3-1.1.0-sources.jar) |
| `io.github.jseproject:jse-api:1.1.0` | BSD 3-Clause | [Maven Central source JAR](https://repo.maven.apache.org/maven2/io/github/jseproject/jse-api/1.1.0/jse-api-1.1.0-sources.jar) |
| `com.googlecode.soundlibs:tritonus-share:0.3.7.4` | LGPL 2.1 in published parent POM; source headers retain individual notices | [Maven Central source JAR](https://repo.maven.apache.org/maven2/com/googlecode/soundlibs/tritonus-share/0.3.7.4/tritonus-share-0.3.7.4-sources.jar) |

Published POMs, license texts and a notice are included under `licenses/audio/` in application resources. The JSE POMs credit Naoko Mitsurugi (`Tianscar`). Tritonus metadata credits Florian Bomers and Patrik Duditš; its source retains other original notices, including Matthias Pfisterer. The MP3 SPI includes Java MP3 components in its published source artifact. The JSE source artifacts and POMs remain available from Maven Central; their linked GitHub repositories were unavailable during this verification.

To replace a library, build its published source, update the dependency in `server/build.gradle`, regenerate dependency locks and rebuild the application. The application imposes no library integrity check. See the included notices and upstream licenses for terms.

The [test fixture](../server/src/test/resources/com/twisteddiary/providers/sarvam/README.md) was generated locally from zero-valued samples. It is silent codec data, not a recording, narration, song, approved sample or voice audition. Passing its test establishes format handling only.

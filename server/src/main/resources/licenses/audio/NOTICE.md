# JavaSound MP3 dependency notices

This distribution includes unmodified dependency JARs:

- `io.github.jseproject:jse-spi-mp3:1.1.0`, LGPL 2.1 per its published POM. Developer: Naoko Mitsurugi (`Tianscar`). Source: https://repo.maven.apache.org/maven2/io/github/jseproject/jse-spi-mp3/1.1.0/jse-spi-mp3-1.1.0-sources.jar
- `io.github.jseproject:jse-api:1.1.0`, BSD 3-Clause per its published POM. Developer: Naoko Mitsurugi (`Tianscar`). Source: https://repo.maven.apache.org/maven2/io/github/jseproject/jse-api/1.1.0/jse-api-1.1.0-sources.jar
- `com.googlecode.soundlibs:tritonus-share:0.3.7.4`, LGPL 2.1 per its published parent POM. Metadata credits Florian Bomers (original author) and Patrik Duditš (packager). Original source also retains individual notices, including Matthias Pfisterer. Source: https://repo.maven.apache.org/maven2/com/googlecode/soundlibs/tritonus-share/0.3.7.4/tritonus-share-0.3.7.4-sources.jar

The MP3 SPI contains additional Java MP3 components in its original source artifact. Original source is unmodified. The JSE published source JARs do not include a project copyright notice; attribution here preserves their published metadata. `BSD-3-Clause.txt` is the full SPDX license template, with upstream copyright information supplied by the POM rather than invented here.

Libraries are packaged as separate JARs in `BOOT-INF/lib`. To replace them, build the linked original sources, update the corresponding dependency in `server/build.gradle`, regenerate dependency locks and rebuild the application. No library integrity check is imposed by the application. License texts and published POMs accompany this notice.

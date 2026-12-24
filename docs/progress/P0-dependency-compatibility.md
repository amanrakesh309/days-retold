# P0 dependency compatibility

Evidence checked on **24 December 2026 UTC** (25 December 2026 IST). These checks establish published versions and declared compatibility. Build, browser and runtime results belong in the [P0 report](P0-report.md).

## Selected Java and build stack

| Component | Selected or observed version | Evidence |
|---|---|---|
| Java toolchain | Java 21 | Architecture requirement; configured in `server/build.gradle` |
| Local Java installation | Homebrew OpenJDK **21.0.13.0.3** | `/opt/homebrew/opt/openjdk@21/bin/java -version`; runtime and VM report build `21.0.13.0.3` |
| Spring Boot and its Gradle plugin | **4.2.1** | Maven Central returned HTTP 200 for the application, Gradle plugin, MVC starter and MVC test starter POMs |
| Gradle wrapper | **9.8.2** | `gradle/wrapper/gradle-wrapper.properties`; selected repository version |
| Local Node.js | **26.12.1** | `node --version` |
| Local npm | **11.20.0** | `npm --version` |

Spring Boot 4.2 supports Java 17 through 27 and Gradle 8.14+ or 9.x. Java 21 and the selected Gradle 9.8.2 therefore satisfy the declared requirements. Gradle supports running on Java 21 from version 8.5 onward. Sources: [Spring Boot requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Boot Gradle plugin](https://docs.spring.io/spring-boot/gradle-plugin/index.html), [Gradle compatibility matrix](https://docs.gradle.org/current/userguide/compatibility.html).

Spring Boot **4.2.1 is available**, rather than a snapshot or hypothetical release: [project release page](https://spring.io/projects/spring-boot/), [4.2.1 application POM](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot/4.2.1/spring-boot-4.2.1.pom), [4.2.1 Gradle plugin POM](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-gradle-plugin/4.2.1/spring-boot-gradle-plugin-4.2.1.pom).

The selected distribution's official SHA-256 is `21bd5da2de49b642904077f38c0efdc7778e92b3ed0889392dca61b97e389607`. Source: [Gradle 9.8.2 binary distribution checksum](https://services.gradle.org/distributions/gradle-9.8.2-bin.zip.sha256). Gradle 9.9.4 was also available during research; **the repository deliberately selects 9.8.2** and does not claim to use 9.9.4.

## Spring-managed dependencies

Use the pinned `org.springframework.boot:spring-boot-dependencies:4.2.1` platform and lock resolved configurations. Avoid overriding its individual test and framework versions without a demonstrated need.

| Managed component | Version in the 4.2.1 BOM |
|---|---|
| Spring Framework, including MVC and MockMvc (`spring-test`) | **7.1.1** |
| JUnit Jupiter and JUnit Platform | **6.1.3** |
| Jackson BOM | **3.1.9** |

These values were read directly from the published [Spring Boot 4.2.1 BOM](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.1/spring-boot-dependencies-4.2.1.pom). Boot 4's MVC-specific starters are available as [spring-boot-starter-webmvc](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-starter-webmvc/4.2.1/spring-boot-starter-webmvc-4.2.1.pom) and [spring-boot-starter-webmvc-test](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-starter-webmvc-test/4.2.1/spring-boot-starter-webmvc-test-4.2.1.pom).

## Frontend versions and constraints

The following exact versions were verified directly against the official npm registry. The frontend implementation pins its selected dependencies in `web/package.json` and records their resolution in `web/package-lock.json`.

| Package | Verified version | Relevant declared requirement |
|---|---|---|
| [react](https://registry.npmjs.org/react/19.3.1) | **19.3.1** | Paired with the same React DOM version |
| [react-dom](https://registry.npmjs.org/react-dom/19.3.1) | **19.3.1** | React `^19.3.1` |
| [react-router-dom](https://registry.npmjs.org/react-router-dom/7.18.8) | **7.18.8** | Node `>=20`; React and React DOM `>=18` |
| [typescript](https://registry.npmjs.org/typescript/7.1.2) | **7.1.2** | Node `>=16.20.0` |
| [vite](https://registry.npmjs.org/vite/8.4.6) | **8.4.6** | Node `^20.19.0 \|\| >=22.12.0` |
| [@vitejs/plugin-react](https://registry.npmjs.org/@vitejs/plugin-react/6.4.0) | **6.4.0** | Vite `^8.0.0`; Node `^20.19.0 \|\| >=22.12.0` |
| [dexie](https://registry.npmjs.org/dexie/4.4.7) | **4.4.7** | Browser IndexedDB; no Node engine constraint declared |
| [vitest](https://registry.npmjs.org/vitest/5.1.2) | **5.1.2** | Vite `^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0`; Node `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0` |
| [jsdom](https://registry.npmjs.org/jsdom/31.3.0) | **31.3.0** | Node `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` |
| [@testing-library/react](https://registry.npmjs.org/@testing-library/react/16.3.3) | **16.3.3** | React/DOM and their types `^18 \|\| ^19`; Testing Library DOM `^10`; Node `>=18` |
| [@testing-library/dom](https://registry.npmjs.org/@testing-library/dom/10.4.2) | **10.4.2** | Node `>=18` |
| [@testing-library/jest-dom](https://registry.npmjs.org/@testing-library/jest-dom/8.0.0) | **8.0.0** | Vitest `>=5 <6`; Testing Library DOM `>=10 <11`; Node `>=22` |
| [@testing-library/user-event](https://registry.npmjs.org/@testing-library/user-event/14.6.15) | **14.6.15** | Testing Library DOM `>=7.21.4`; Node `>=12` |
| [fake-indexeddb](https://registry.npmjs.org/fake-indexeddb/6.2.9) | **6.2.9** | Node `>=18` |
| [@playwright/test](https://registry.npmjs.org/@playwright/test/1.66.1) | **1.66.1** | Node `>=20`; matching Playwright **1.66.1** dependency |
| [@types/react](https://registry.npmjs.org/@types/react/19.3.4) | **19.3.4** | React 19 typings |
| [@types/react-dom](https://registry.npmjs.org/@types/react-dom/19.3.0) | **19.3.0** | `@types/react ^19.3.0` |
| [@types/node](https://registry.npmjs.org/@types/node/26.6.12) | **26.6.12** | Node 26 typings |

The observed Node **26.12.1** satisfies every listed engine requirement. The selected React, Vite, Vitest, Testing Library and typings versions satisfy their listed peer ranges. The React plugin's OXC/Babel/compiler peers are optional; ordinary React transformation does not require enabling the React Compiler. See also [Vite setup](https://v8.vite.dev/guide/), [Vitest setup](https://main.vitest.dev/guide/), [Dexie React guide](https://dexie.org/docs/Tutorial/React).

Current Playwright supports Node 22, 24 and 26 and requires macOS 14 or later on Mac. Browser binaries must match the pinned Playwright version. Source: [Playwright system requirements](https://playwright.dev/docs/intro#system-requirements). Viewport emulation does not establish physical-device or hosted HTTPS verification.

## Scope of the evidence

Research used public package metadata and documentation only. It read no real API keys, instantiated no Sarvam clients and made no AI/provider requests. Compatibility declarations do not replace the phase's compilation, lockfile, packaged-app, profile-isolation and browser checks.

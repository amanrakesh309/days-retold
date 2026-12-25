package com.twisteddiary.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.access.PaidProcessing;
import com.twisteddiary.budget.*;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.story.StoryContracts.Language;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

/** The only active provider grant is a test-defined bean with a literal loopback target. */
@SpringBootTest(properties="spring.profiles.active=sarvam")
@AutoConfigureMockMvc
@Import(RehearsalSecurityHttpTest.Rehearsal.class)
class RehearsalSecurityHttpTest {
    @Autowired MockMvc mvc;
    @Autowired Harness harness;
    private static final JsonMapper JSON=JsonMapper.builder().build();
    @DynamicPropertySource static void operator(DynamicPropertyRegistry properties) {
        properties.add("twisted-diary.operator.username",()->"fictional-operator");
        properties.add("twisted-diary.operator.password-hash",()->"{bcrypt}"+new BCryptPasswordEncoder(10).encode("fictional-session-password"));
    }
    private MockHttpSession login() throws Exception {
        var first=mvc.perform(get("/api/v1/capabilities")).andReturn();
        var session=(MockHttpSession)first.getRequest().getSession(false);
        String token=JSON.readTree(first.getResponse().getContentAsString()).get("csrfToken").stringValue();
        mvc.perform(post("/session/login").session(session).header("X-CSRF-TOKEN",token)
                .param("username","fictional-operator").param("password","fictional-session-password"))
                .andExpect(status().isOk());
        return session;
    }
    @Test void staleMockReviewAndExpiredOrAnonymousSessionsNeverReachTheStub() throws Exception {
        int before=harness.requests.get();
        mvc.perform(post("/api/v1/translations").with(csrf().asHeader()).contentType("application/json").content(translation()))
                .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("Location"));
        var session=login();
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.mode").value("sarvam"))
                .andExpect(jsonPath("$.story.provider").value("sarvam"))
                .andExpect(jsonPath("$.narration.codec").value("wav"));
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","mock")
                .header("Idempotency-Key",UUID.randomUUID()).contentType("application/json").content(translation()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("MODE_CHANGED"));
        session.invalidate();
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").with(csrf().asHeader()).contentType("audio/wav").content(wav()))
                .andExpect(status().isUnauthorized());
        assertThat(harness.requests.get()).isEqualTo(before);
    }
    @Test void explicitSessionCallsUseEveryAdapterAndOneReservationPerNarrationPart() throws Exception {
        var session=login(); int before=harness.requests.get();
        var operation=UUID.randomUUID();
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",operation).contentType("application/json").content(translation()))
                .andExpect(status().isOk()).andExpect(header().string("X-Provider","sarvam"))
                .andExpect(header().string("X-Model","mayura:v1")).andExpect(jsonPath("$.text").value("उसने प्रस्ताव नहीं भेजा।"));
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",operation).contentType("application/json").content(translation()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("DUPLICATE_OPERATION"));
        mvc.perform(post("/api/v1/stories").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",UUID.randomUUID()).contentType("application/json")
                .content("{\"excerpt\":\"SYNTHETIC_HTTP_PRIVATE_MARKER\",\"style\":\"comedy\",\"language\":\"en-IN\"}"))
                .andExpect(status().isOk()).andExpect(header().string("X-Model","sarvam-105b"));
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",UUID.randomUUID()).contentType("audio/wav").content(wav()))
                .andExpect(status().isOk()).andExpect(header().string("X-Model","saaras:v4"));
        mvc.perform(post("/api/v1/narrations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",UUID.randomUUID()).contentType("application/json").content(narration("The door waited.")))
                .andExpect(status().isOk()).andExpect(content().contentType("audio/wav"))
                .andExpect(header().string("X-Model","bulbul:v4-pro"))
                .andExpect(header().string("X-TTS-Warning","incomplete-quality-checks"))
                .andExpect(result->assertThat(result.getResponse().getContentAsByteArray()).isEqualTo(wav()));
        assertThat(harness.requests.get()-before).isEqualTo(4);
    }
    @Test void forgedNarrationAndMissingOrForeignTokensNeverReachTheStub() throws Exception {
        var session=login(); int before=harness.requests.get();
        mvc.perform(post("/api/v1/narrations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam")
                .header("Idempotency-Key",UUID.randomUUID()).contentType("application/json").content(narration("<shout>forged")))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(post("/api/v1/narrations").session(session).contentType("application/json").content(narration("Hello.")))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("CSRF_REQUIRED"));
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").session(session).with(csrf().asHeader()).header("Origin","https://other.invalid")
                .contentType("audio/wav").content(wav())).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("ORIGIN_DENIED"));
        assertThat(harness.requests.get()).isEqualTo(before);
    }
    private static String translation() {return "{\"text\":\"He did not send the proposal.\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}";}
    private static String narration(String text) {return JSON.writeValueAsString(Map.of("playbackId",UUID.randomUUID(),"partIndex",0,"partCount",1,"language","en-IN","voiceId","fictional_en","delivery","plain","text",text,"rulesVersion",1)).replace("}",",\"emotion\":null,\"soundAfter\":null}");}
    private static byte[] wav() {
        var bytes=ByteBuffer.allocate(684).order(ByteOrder.LITTLE_ENDIAN);
        bytes.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(676).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII))
                .putInt(16).putShort((short)1).putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16)
                .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(640);
        return bytes.array();
    }
    @TestConfiguration(proxyBeanMethods=false) static class Rehearsal {
        @Bean Harness harness() throws Exception {return new Harness();}
        @Bean @Primary PaidProcessing loopbackProcessing(Harness harness) {
            var rate=new PriceBounds.Rate(1,1,1);
            return PaidProcessing.rehearse(URI.create("http://127.0.0.1:"+harness.server.getAddress().getPort()),"fictional-http-credential",
                    Set.of(new SarvamRehearsal.VoicePair("bulbul:v4-pro","fictional_en",Language.EN_IN)),harness.ledger,
                    new PriceBounds(Map.of(Service.NARRATION,rate,Service.TRANSLATION,rate,Service.TRANSCRIPTION,rate),rate,rate),
                    Allowance.INTEGRATION,"bulbul:v4-pro",Duration.ofSeconds(2));
        }
    }
    static final class Harness implements AutoCloseable {
        final AtomicInteger requests=new AtomicInteger(); final HttpServer server; final SpendingLedger ledger; final Path directory;
        Harness() throws Exception {
            directory=Files.createTempDirectory("days-retold-http-");
            Path db=Files.createDirectory(directory.resolve("volume")).resolve("budget"), anchor=Files.createDirectory(directory.resolve("anchor")).resolve("state");
            ledger=SpendingLedger.open(db,anchor,BudgetProvisioner.provision(db,anchor));
            server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
            server.createContext("/",exchange->{
                requests.incrementAndGet(); exchange.getRequestBody().readAllBytes();
                String response=switch(exchange.getRequestURI().getPath()) {
                    case "/translate"->"{\"translated_text\":\"उसने प्रस्ताव नहीं भेजा।\"}";
                    case "/speech-to-text"->"{\"transcript\":\"Fictional transcript only.\",\"language_code\":\"en-IN\"}";
                    case "/text-to-speech"->JSON.writeValueAsString(Map.of("audios",java.util.List.of(Base64.getEncoder().encodeToString(wav())),"warnings",java.util.List.of("opaque synthetic warning")));
                    default->JSON.writeValueAsString(Map.of("model","sarvam-105b","choices",java.util.List.of(Map.of("finish_reason","stop","message",Map.of("role","assistant","content","{\"title\":\"The Proposal\",\"scene\":\"The writer let the envelope wait.\",\"proposal\":null}")))));
                };
                byte[] body=response.getBytes(StandardCharsets.UTF_8); exchange.getResponseHeaders().set("Content-Type","application/json");
                exchange.sendResponseHeaders(200,body.length); exchange.getResponseBody().write(body); exchange.close();
            }); server.start();
        }
        public void close() throws Exception {server.stop(0);ledger.close();try(var paths=Files.walk(directory)){for(Path p:paths.sorted(java.util.Comparator.reverseOrder()).toList()) Files.delete(p);}}
    }
}

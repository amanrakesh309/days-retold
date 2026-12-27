package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import java.net.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.*;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

/** Actual application routes and security with a private fictional session and a loopback-only factory. */
@SpringBootTest(properties="spring.profiles.active=sarvam")
@AutoConfigureMockMvc
@Import(LiveAdmissionHttpTest.Fixture.class)
class LiveAdmissionHttpTest {
    @Autowired MockMvc mvc;
    @Autowired Harness harness;
    private static final JsonMapper JSON=JsonMapper.builder().build();
    @DynamicPropertySource static void operator(DynamicPropertyRegistry properties) {
        properties.add("twisted-diary.operator.username",()->"fictional-p7-operator");
        properties.add("twisted-diary.operator.password-hash",()->"{bcrypt}"+new BCryptPasswordEncoder(10).encode("fictional-p7-password"));
    }
    private MockHttpSession login() throws Exception {
        var first=mvc.perform(get("/api/v1/capabilities")).andReturn();var session=(MockHttpSession)first.getRequest().getSession(false);
        String token=JSON.readTree(first.getResponse().getContentAsString()).get("csrfToken").stringValue();
        mvc.perform(post("/session/login").session(session).header("X-CSRF-TOKEN",token).param("username","fictional-p7-operator").param("password","fictional-p7-password")).andExpect(status().isOk());return session;
    }
    @Test void onlyApprovedServicesAppearAfterLoginAndNarrationNeverDispatches() throws Exception {
        int before=harness.calls.get();
        mvc.perform(get("/api/v1/capabilities")).andExpect(jsonPath("$.mode").value("restricted")).andExpect(jsonPath("$.allowedOperations").isEmpty());
        var session=login();
        mvc.perform(get("/api/v1/capabilities").session(session)).andExpect(jsonPath("$.mode").value("sarvam"))
            .andExpect(jsonPath("$.allowedOperations.length()").value(3)).andExpect(jsonPath("$.story.available").value(true))
            .andExpect(jsonPath("$.narration.paidAvailable").value(false)).andExpect(jsonPath("$.narration.directionEnabled").value(false)).andExpect(jsonPath("$.narration.voices").isEmpty());
        mvc.perform(post("/api/v1/narrations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam").contentType("application/json").content("{}"))
            .andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.code").value("OPERATIONS_DISABLED"));
        assertEquals(before,harness.calls.get());
    }
    @Test void threeExplicitActionsUseTheSharedContractsAndRetainOriginalAdmissionRules() throws Exception {
        var session=login();int before=harness.calls.get();
        mvc.perform(post("/api/v1/stories").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam").header("Idempotency-Key",UUID.randomUUID()).contentType("application/json")
            .content("{\"excerpt\":\"A fictional proposal stayed unsent.\",\"style\":\"comedy\",\"language\":\"en-IN\"}"))
            .andExpect(status().isOk()).andExpect(header().string("X-Model","sarvam-105b"));
        UUID translation=UUID.randomUUID();
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam").header("Idempotency-Key",translation).contentType("application/json").content(translation()))
            .andExpect(status().isOk()).andExpect(header().string("X-Model","mayura:v1"));
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam").header("Idempotency-Key",UUID.randomUUID()).contentType("audio/wav").content(wav()))
            .andExpect(status().isOk()).andExpect(header().string("X-Model","saaras:v4"));
        assertEquals(before+3,harness.calls.get());
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","sarvam").header("Idempotency-Key",translation).contentType("application/json").content(translation())).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/translations").session(session).with(csrf().asHeader()).header("X-Expected-Mode","mock").header("Idempotency-Key",UUID.randomUUID()).contentType("application/json").content(translation())).andExpect(status().isConflict());
        assertEquals(before+3,harness.calls.get());
    }
    private static String translation(){return "{\"text\":\"He did not send the proposal.\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}";}
    private static byte[] wav(){var buffer=ByteBuffer.allocate(364).order(ByteOrder.LITTLE_ENDIAN);buffer.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(356).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII)).putInt(16).putShort((short)1).putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16).put("data".getBytes(StandardCharsets.US_ASCII)).putInt(320);return buffer.array();}
    @TestConfiguration(proxyBeanMethods=false) static class Fixture {
        @Bean Harness harness() throws Exception{return new Harness();}
        @Bean @Primary PaidProcessing permittedFixture(Harness harness){return PaidProcessing.authorisedFixture(harness.session,harness.ledger,SarvamRehearsal.create(harness.endpoint,"fictional-p7-http-key",Set.of(),Duration.ofSeconds(2)));}
    }
    static final class Harness implements AutoCloseable {
        final Path directory;final HttpServer server;final URI endpoint;final SpendingLedger ledger;final LiveSession session;final AtomicInteger calls=new AtomicInteger();
        Harness() throws Exception {
            directory=Files.createTempDirectory("days-retold-p7-http-");Path db=Files.createDirectory(directory.resolve("volume")).resolve("budget"),anchor=Files.createDirectory(directory.resolve("independent")).resolve("anchor");UUID id=BudgetProvisioner.provision(db,anchor);
            var fields=new LinkedHashMap<String,Object>();var rate=Map.of("numeratorSubunits",1,"denominatorUnits",1,"minimumSubunits",0);Instant now=Instant.now();
            fields.put("schemaVersion",1);fields.put("approved",true);fields.put("sessionId",UUID.randomUUID().toString());fields.put("issuedAt",now.minusSeconds(1).toString());fields.put("expiresAt",now.plusSeconds(3600).toString());fields.put("allowance","INTEGRATION");fields.put("databaseBase",db.toString());fields.put("anchor",anchor.toString());fields.put("ledgerId",id.toString());fields.put("baselineReservedSubunits",0);fields.put("sessionLimitSubunits",100000);fields.put("services",List.of("STORY","TRANSCRIPTION","TRANSLATION"));fields.put("pricesConfirmed",true);fields.put("priceReview","Fictional loopback rate.");fields.put("rates",Map.of("storyInput",rate,"storyOutput",rate,"transcription",rate,"translation",rate));
            Path file=directory.resolve("session.json");Files.write(file,JSON.writeValueAsBytes(fields));Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));session=LiveSession.load(file,Clock.systemUTC());ledger=session.openLedger();
            server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);endpoint=URI.create("http://127.0.0.1:"+server.getAddress().getPort());
            server.createContext("/",exchange->{calls.incrementAndGet();exchange.getRequestBody().readAllBytes();String body=switch(exchange.getRequestURI().getPath()) {
                case "/translate"->"{\"translated_text\":\"उसने प्रस्ताव नहीं भेजा।\"}";
                case "/speech-to-text"->"{\"transcript\":\"Fictional transcript only.\",\"language_code\":\"en-IN\"}";
                default->JSON.writeValueAsString(Map.of("model","sarvam-105b","choices",List.of(Map.of("finish_reason","stop","message",Map.of("role","assistant","content","{\"title\":\"The Envelope\",\"scene\":\"The writer let the proposal wait.\",\"proposal\":null}")))));
            };byte[] bytes=body.getBytes(StandardCharsets.UTF_8);exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();});server.start();
        }
        public void close() throws Exception{server.stop(0);ledger.close();try(var paths=Files.walk(directory)){for(Path path:paths.sorted(Comparator.reverseOrder()).toList())Files.deleteIfExists(path);}}
    }
}

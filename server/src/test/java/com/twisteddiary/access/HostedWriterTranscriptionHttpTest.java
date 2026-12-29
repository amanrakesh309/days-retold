package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.hosting.HostedProxyFilter;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import java.net.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.*;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.*;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.*;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

/** Real hosted/writer/CSRF/spending boundary, with fictional credentials and loopback speech only. */
@SpringBootTest(properties={"spring.profiles.active=sarvam", "twisted-diary.hosting.enabled=true",
        "twisted-diary.hosting.public-origin=https://days-retold.example",
        "twisted-diary.hosting.proxy-secret=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"})
@AutoConfigureMockMvc
@Import(HostedWriterTranscriptionHttpTest.Fixture.class)
class HostedWriterTranscriptionHttpTest {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final String SECRET = "a".repeat(64);
    private static final Path ACCOUNTS = Path.of(System.getProperty("java.io.tmpdir"), "fictional-hosted-asr-" + UUID.randomUUID(), "accounts");
    @DynamicPropertySource static void config(DynamicPropertyRegistry p) { p.add("twisted-diary.accounts.database-base", () -> ACCOUNTS.toString()); }
    @Autowired MockMvc mvc;
    @Autowired Harness harness;
    private MockHttpServletRequestBuilder edge(MockHttpServletRequestBuilder request) { return request.header(HostedProxyFilter.SECRET_HEADER, SECRET); }
    private MockHttpSession writer() throws Exception {
        var first = mvc.perform(edge(get("/auth/session"))).andReturn();
        var session = (MockHttpSession) first.getRequest().getSession();
        String token = JSON.readTree(first.getResponse().getContentAsString()).get("csrfToken").stringValue();
        mvc.perform(edge(post("/auth/register")).session(session).header("X-CSRF-TOKEN", token)
                .contentType("application/x-www-form-urlencoded").param("username", "asr_" + UUID.randomUUID().toString().substring(0, 8))
                .param("password", "Fictional hosted transcription password!").param("confirmation", "Fictional hosted transcription password!"))
                .andExpect(status().isCreated());
        return session;
    }
    private MockHttpServletRequestBuilder speech(UUID id) {
        return edge(post("/api/v1/transcriptions?mode=codemix")).header("Origin", "https://days-retold.example")
                .header("X-Expected-Mode", "sarvam").header("Idempotency-Key", id).contentType("audio/wav").content(wav());
    }
    @Test void writerCanOnlyTranscribeWithinTheDurableGrantWithoutAcquiringOperatorAccess() throws Exception {
        mvc.perform(edge(get("/api/v1/capabilities"))).andExpect(jsonPath("$.mode").value("restricted"));
        mvc.perform(speech(UUID.randomUUID()).with(csrf().asHeader())).andExpect(status().isUnauthorized());
        var session = writer();
        mvc.perform(edge(get("/api/v1/capabilities")).session(session))
                .andExpect(jsonPath("$.mode").value("sarvam")).andExpect(jsonPath("$.allowedOperations.length()").value(1))
                .andExpect(jsonPath("$.allowedOperations[0]").value("transcriptions"))
                .andExpect(jsonPath("$.access.authenticated").value(false)).andExpect(jsonPath("$.story.available").value(false))
                .andExpect(jsonPath("$.narration.paidAvailable").value(false));
        mvc.perform(speech(UUID.randomUUID()).session(session)).andExpect(status().isForbidden());
        mvc.perform(edge(post("/api/v1/stories")).session(session).with(csrf().asHeader()).contentType("application/json").content("{}"))
                .andExpect(status().is4xxClientError());
        mvc.perform(edge(post("/api/v1/transcriptions?mode=codemix")).session(session).with(csrf().asHeader())
                .header("Origin", "https://untrusted.example").header("X-Expected-Mode", "sarvam").header("Idempotency-Key", UUID.randomUUID())
                .contentType("audio/wav").content(wav())).andExpect(status().isForbidden());
        mvc.perform(edge(post("/api/v1/transcriptions?mode=codemix")).session(session).with(csrf().asHeader())
                .header("X-Expected-Mode", "mock").header("Idempotency-Key", UUID.randomUUID()).contentType("audio/wav").content(wav()))
                .andExpect(status().isConflict());
        assertEquals(0, harness.calls.get());
        UUID id = UUID.randomUUID();
        mvc.perform(speech(id).session(session).with(csrf().asHeader())).andExpect(status().isOk())
                .andExpect(header().string("X-Provider", "sarvam")).andExpect(header().string("X-Model", "saaras:v4"));
        mvc.perform(speech(id).session(session).with(csrf().asHeader())).andExpect(status().isConflict());
        mvc.perform(speech(UUID.randomUUID()).session(session).with(csrf().asHeader())).andExpect(status().isOk());
        assertEquals(2, harness.calls.get());
        assertEquals(2_000, harness.ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        mvc.perform(edge(get("/api/v1/capabilities")).session(session)).andExpect(jsonPath("$.mode").value("restricted"))
                .andExpect(jsonPath("$.allowedOperations").isEmpty()).andExpect(jsonPath("$.access.authenticated").value(false));
        mvc.perform(speech(UUID.randomUUID()).session(session).with(csrf().asHeader())).andExpect(status().is4xxClientError());
        assertEquals(2, harness.calls.get());
    }
    private static byte[] wav() {
        var b = ByteBuffer.allocate(364).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(356).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII))
                .putInt(16).putShort((short)1).putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16)
                .put("data".getBytes(StandardCharsets.US_ASCII)).putInt(320);
        return b.array();
    }
    @TestConfiguration(proxyBeanMethods=false) static class Fixture {
        @Bean Harness harness() throws Exception { return new Harness(); }
        @Bean @Primary PaidProcessing permittedFixture(Harness h) {
            return PaidProcessing.authorisedFixture(h.session, h.ledger,
                    SarvamRehearsal.create(h.endpoint, "fictional-hosted-asr-key", Set.of(), Duration.ofSeconds(2)));
        }
    }
    static final class Harness implements AutoCloseable {
        final HttpServer server;
        final URI endpoint;
        final SpendingLedger ledger;
        final LiveSession session;
        final AtomicInteger calls = new AtomicInteger();
        Harness() throws Exception {
            Path directory = Files.createTempDirectory("fictional-hosted-asr-");
            Path db = Files.createDirectory(directory.resolve("volume")).resolve("budget");
            Path anchor = Files.createDirectory(directory.resolve("independent")).resolve("state");
            UUID ledgerId = BudgetProvisioner.provision(db, anchor); Instant now = Instant.now();
            var fields = new LinkedHashMap<String,Object>();
            fields.put("schemaVersion", 3); fields.put("approved", true); fields.put("writerTranscription", true);
            fields.put("sessionId", UUID.randomUUID().toString()); fields.put("issuedAt", now.minusSeconds(1).toString());
            fields.put("expiresAt", now.plus(Duration.ofDays(30)).minusSeconds(1).toString()); fields.put("allowance", "INTEGRATION");
            fields.put("databaseBase", db.toString()); fields.put("anchor", anchor.toString()); fields.put("ledgerId", ledgerId.toString());
            fields.put("baselineReservedSubunits", 0); fields.put("sessionLimitSubunits", 2_000);
            fields.put("baselineOperationCount", 0); fields.put("operationLimit", 8); fields.put("services", List.of("TRANSCRIPTION"));
            fields.put("pricesConfirmed", true); fields.put("priceReview", "Fictional loopback rate; no external calls.");
            fields.put("rates", Map.of("transcription", Map.of("numeratorSubunits", 1, "denominatorUnits", 1, "minimumSubunits", 0)));
            Path file = directory.resolve("grant.json"); Files.write(file, JSON.writeValueAsBytes(fields));
            Files.setPosixFilePermissions(file, PosixFilePermissions.fromString("rw-------"));
            session = LiveSession.load(file, Clock.systemUTC()); ledger = session.openLedger();
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            endpoint = URI.create("http://127.0.0.1:" + server.getAddress().getPort());
            server.createContext("/speech-to-text", exchange -> {
                calls.incrementAndGet(); exchange.getRequestBody().readAllBytes();
                byte[] bytes = "{\"transcript\":\"A fictional paper kite stayed by the window.\",\"language_code\":\"en-IN\"}".getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json"); exchange.sendResponseHeaders(200, bytes.length);
                exchange.getResponseBody().write(bytes); exchange.close();
            }); server.start();
        }
        public void close() { server.stop(0); ledger.close(); }
    }
}

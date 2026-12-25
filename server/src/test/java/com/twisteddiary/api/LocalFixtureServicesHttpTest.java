package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"spring.profiles.active=local", "SARVAM_API_KEY=fictional-not-a-key", "SARVAM_ENABLED=true"})
@AutoConfigureMockMvc
class LocalFixtureServicesHttpTest {
    static final AtomicInteger requests = new AtomicInteger();
    static HttpServer stub;
    @Autowired MockMvc mvc;
    @DynamicPropertySource static void local(DynamicPropertyRegistry registry) throws Exception {
        stub = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        stub.createContext("/", exchange -> { requests.incrementAndGet(); exchange.sendResponseHeaders(503, -1); exchange.close(); });
        stub.start();
        registry.add("twisted-diary.ollama.base-url", () -> "http://127.0.0.1:" + stub.getAddress().getPort());
    }
    @AfterAll static void stop() { if (stub != null) stub.stop(0); }
    @Test void localSpeechFixturesNeedNoModelRequestKeyOrFallback() throws Exception {
        mvc.perform(post("/api/v1/transcriptions?mode=codemix").header("X-Expected-Mode", "local")
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType("audio/wav").content(FixtureServicesHttpTest.wav(160)))
                .andExpect(status().isOk()).andExpect(header().string("X-Provider", "fixture"))
                .andExpect(header().string("X-Model", "fixture-v1"));
        mvc.perform(post("/api/v1/translations").header("X-Expected-Mode", "local")
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"text\":\"I did not send the proposal.\",\"sourceLanguage\":\"en-IN\",\"targetLanguage\":\"hi-IN\"}"))
                .andExpect(status().isOk()).andExpect(header().string("X-Provider", "fixture"))
                .andExpect(jsonPath("$.text").value("मैंने प्रस्ताव नहीं भेजा।"));
        assertThat(requests).hasValue(0);
    }
}

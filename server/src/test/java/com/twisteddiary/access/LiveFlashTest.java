package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.live.*;
import com.twisteddiary.providers.sarvam.*;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import java.net.*;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.csrf.DefaultCsrfToken;
import com.twisteddiary.api.FoundationController;
import com.twisteddiary.config.BulbulFoundation;
import com.twisteddiary.config.RuntimeMode;
import tools.jackson.databind.json.JsonMapper;

class LiveFlashTest {
    @TempDir Path temporary;
    final Instant now=Instant.parse("2026-12-28T12:00:00Z");
    final Clock clock=Clock.fixed(now,ZoneOffset.UTC);
    Path grant(boolean approved) throws Exception {
        Path db=Files.createDirectories(temporary.resolve("volume")).resolve("budget"),anchor=Files.createDirectories(temporary.resolve("independent")).resolve("state");
        UUID id=BudgetProvisioner.provision(db,anchor);
        var fields=new LinkedHashMap<String,Object>();fields.put("schemaVersion",2);fields.put("approved",approved);fields.put("sessionId",UUID.randomUUID().toString());
        fields.put("issuedAt",now.toString());fields.put("expiresAt",now.plusSeconds(3600).toString());fields.put("allowance","INTEGRATION");fields.put("databaseBase",db.toString());fields.put("anchor",anchor.toString());fields.put("ledgerId",id.toString());
        fields.put("baselineReservedSubunits",0);fields.put("baselineOperationCount",0);fields.put("operationLimit",2);fields.put("sessionLimitSubunits",1000);fields.put("services",List.of("NARRATION"));
        fields.put("pricesConfirmed",true);fields.put("priceReview","Fictional loopback rates; no external service.");fields.put("rates",Map.of("narrationFlash",Map.of("numeratorSubunits",1,"denominatorUnits",1,"minimumSubunits",0)));
        fields.put("narration",Map.of("model",VerifiedFlashVoices.MODEL,"catalogueRevision",VerifiedFlashVoices.REVISION,"voices",List.of(Map.of("speaker","sanchita_en_companion","language","en-IN"))));
        Path file=temporary.resolve("session.json");Files.write(file,JsonMapper.builder().build().writeValueAsBytes(fields));Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));return file;
    }
    @Test void explicitFlashReservesBeforeDispatchDecodesMp3AndRejectsOtherVoicesWithoutFallback() throws Exception {
        Path file=grant(true);var calls=new AtomicInteger();var ledger=new AtomicReference<SpendingLedger>();var mapper=JsonMapper.builder().build();
        byte[] audio;try(var stream=getClass().getResourceAsStream("/com/twisteddiary/providers/sarvam/silence.mp3")){audio=stream.readAllBytes();}
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/text-to-speech",exchange->{
            calls.incrementAndGet();var request=mapper.readTree(exchange.getRequestBody().readAllBytes());
            assertEquals("bulbul:v4-flash",request.get("model").stringValue());assertEquals("mp3",request.get("output_audio_codec").stringValue());assertEquals("sanchita_en_companion",request.get("speaker").stringValue());
            assertTrue(ledger.get().status().allowances().get(Allowance.INTEGRATION).reserved()>0);
            byte[] response=mapper.writeValueAsBytes(Map.of("audios",List.of(Base64.getEncoder().encodeToString(audio))));exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,response.length);exchange.getResponseBody().write(response);exchange.close();
        });server.start();
        try {
            var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->"fictional-flash-live-test",
                (session,budget,key)->{ledger.set(budget);return PaidProcessing.authorisedFixture(session,budget,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),key,session.narrationVoices(),Duration.ofSeconds(2)));},clock);
            try(var processing=result.processing()) {
                assertEquals("LIVE_SESSION_READY",result.code());assertTrue(processing.supports(Service.NARRATION));assertFalse(processing.directionEnabled());assertEquals("audio/mpeg",processing.codec());
                var request=new Narrator.Request(UUID.randomUUID(),0,1,Language.EN_IN,"sanchita_en_companion",Narrator.Delivery.PLAIN,"A fictional lantern waited.",null,null,1);
                assertArrayEquals(audio,processing.narrate(UUID.randomUUID(),request).bytes());assertEquals(1,calls.get());
                var wrong=new Narrator.Request(UUID.randomUUID(),0,1,Language.HI_IN,"sanchita_en_companion",Narrator.Delivery.PLAIN,"काल्पनिक दीपक।",null,null,1);
                assertEquals("UNSUPPORTED_VOICE",assertThrows(StoryFailure.class,()->processing.narrate(UUID.randomUUID(),wrong)).code());assertEquals(1,calls.get());
                assertEquals(1,ledger.get().status().operationCount());assertEquals("Sanchita",VerifiedFlashVoices.label(request.voiceId()));
            }
        } finally {server.stop(0);}
    }
    @Test void unapprovedFlashNeverReadsAKeyOrCreatesAClient() throws Exception {
        Path file=grant(false);var calls=new AtomicInteger();
        var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->{calls.incrementAndGet();throw new AssertionError();},(session,ledger,key)->{throw new AssertionError();},clock);
        assertEquals("LIVE_APPROVAL_REQUIRED",result.code());assertEquals(0,calls.get());assertFalse(result.processing().configured());
    }
    @Test void onlyAnAuthenticatedOperatorSeesApprovedFlashCapabilitiesAndRevocationHidesThem() throws Exception {
        Path file=grant(true);
        var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->"fictional-capabilities-key",
            (session,budget,key)->PaidProcessing.authorisedFixture(session,budget,SarvamRehearsal.create(URI.create("http://127.0.0.1:19559"),key,session.narrationVoices(),Duration.ofSeconds(1))),clock);
        try(var processing=result.processing()) {
            var env=new MockEnvironment();env.setActiveProfiles("sarvam");var runtime=new RuntimeMode(env);
            var controller=new FoundationController(runtime,new BulbulFoundation(),new OperatorAccess(runtime,env),processing,new ProcessingMode(runtime,processing),new com.twisteddiary.config.LocalOllamaSettings(env));
            var csrf=new DefaultCsrfToken("X-CSRF-TOKEN","_csrf","fictional-csrf");
            assertTrue(controller.capabilities(csrf,null,new org.springframework.mock.web.MockHttpServletRequest()).allowedOperations().isEmpty());
            assertTrue(controller.capabilities(csrf,null,new org.springframework.mock.web.MockHttpServletRequest()).narration().voices().isEmpty());
            var operator=UsernamePasswordAuthenticationToken.authenticated("fictional-operator",null,List.of(new SimpleGrantedAuthority("ROLE_OPERATOR")));
            SecurityContextHolder.getContext().setAuthentication(operator);
            var caps=controller.capabilities(csrf,operator,new org.springframework.mock.web.MockHttpServletRequest());
            assertEquals("sarvam",caps.mode());assertEquals(List.of("narrations"),caps.allowedOperations());
            assertEquals("bulbul:v4-flash",caps.narration().model());assertEquals("mp3",caps.narration().codec());
            assertTrue(caps.narration().paidAvailable());assertFalse(caps.narration().directionEnabled());
            assertEquals("Sanchita",caps.narration().voices().getFirst().label());assertEquals("en-IN",caps.narration().voices().getFirst().language());
            Files.delete(file);caps=controller.capabilities(csrf,operator,new org.springframework.mock.web.MockHttpServletRequest());
            assertEquals("restricted",caps.mode());assertFalse(caps.narration().paidAvailable());assertTrue(caps.narration().voices().isEmpty());
        } finally {SecurityContextHolder.clearContext();}
    }
}

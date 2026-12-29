package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.live.*;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.translation.Translator;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class LiveStartupTest {
    @TempDir Path temporary;
    private static final Instant NOW=Instant.parse("2026-12-25T14:00:00Z");
    private final Clock clock=Clock.fixed(NOW,ZoneOffset.UTC);
    private final AtomicInteger keyReads=new AtomicInteger(), factories=new AtomicInteger();
    private Path session(boolean approved) throws Exception {
        Path db=Files.createDirectories(temporary.resolve("volume")).resolve("budget"),anchor=Files.createDirectories(temporary.resolve("independent")).resolve("anchor");
        UUID id=BudgetProvisioner.provision(db,anchor);var rate=Map.of("numeratorSubunits",1,"denominatorUnits",1,"minimumSubunits",0);
        var fields=new LinkedHashMap<String,Object>();fields.put("schemaVersion",1);fields.put("approved",approved);fields.put("sessionId",UUID.randomUUID().toString());
        fields.put("issuedAt",NOW.toString());fields.put("expiresAt",NOW.plusSeconds(3600).toString());fields.put("allowance","INTEGRATION");fields.put("databaseBase",db.toString());fields.put("anchor",anchor.toString());fields.put("ledgerId",id.toString());
        fields.put("baselineReservedSubunits",0);fields.put("sessionLimitSubunits",1000);fields.put("services",List.of("TRANSLATION"));fields.put("pricesConfirmed",true);fields.put("priceReview","Fictional rates only.");fields.put("rates",Map.of("translation",rate));
        Path file=temporary.resolve("session.json");Files.write(file,JsonMapper.builder().build().writeValueAsBytes(fields));Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));return file;
    }
    private LiveStartup.Result configure(String profile,String[] args,boolean operator) {
        return LiveStartup.configure(profile,args,operator,()->{keyReads.incrementAndGet();throw new AssertionError("A key must not be read here.");},
            (session,ledger,key)->{factories.incrementAndGet();throw new AssertionError("No paid client may be constructed here.");},clock);
    }
    @Test void writerGrantRequiresHostedSarvamAndNeverEnablesOtherOfflineProfiles() throws Exception {
        Path file = session(true); var json = JsonMapper.builder().build();
        var fields = (tools.jackson.databind.node.ObjectNode) json.readTree(Files.readAllBytes(file));
        fields.put("schemaVersion", 3).put("writerTranscription", true).put("baselineOperationCount", 0).put("operationLimit", 8);
        fields.set("services", json.valueToTree(List.of("TRANSCRIPTION")));
        fields.set("rates", json.valueToTree(Map.of("transcription", Map.of("numeratorSubunits", 1, "denominatorUnits", 1, "minimumSubunits", 0))));
        Files.write(file, json.writeValueAsBytes(fields));
        assertEquals("LIVE_HOST_REQUIRED", configure("sarvam", new String[]{"--live-session=" + file}, true).code());
        for (String profile : List.of("mock", "local")) {
            assertEquals("OFFLINE_PROFILE", LiveStartup.configure(profile, new String[]{"--live-session=" + file}, false, true,
                    () -> { throw new AssertionError("Offline configuration must not read a key."); },
                    (grant, ledger, key) -> { throw new AssertionError("Offline configuration must not create a paid client."); }, clock).code());
        }
        var result = LiveStartup.configure("sarvam", new String[]{"--live-session=" + file}, false, true, () -> "fictional-hosted-key",
                (grant, ledger, key) -> PaidProcessing.authorisedFixture(grant, ledger, SarvamRehearsal.create(
                        URI.create("http://127.0.0.1:9"), key, Set.of(), Duration.ofSeconds(1))), clock);
        try (var processing = result.processing()) {
            assertEquals("LIVE_SESSION_READY", result.code());
            assertTrue(processing.writerTranscriptionAvailable());
            assertFalse(processing.supports(Service.STORY)); assertFalse(processing.supports(Service.TRANSLATION));
        }
    }
    @Test void titleAndMaskedSceneAreReservedTogetherBeforeEitherCallAndFinishAfterGrantCloses() throws Exception {
        Path file=session(true); var ledgerRef=new java.util.concurrent.atomic.AtomicReference<SpendingLedger>();
        var reserved=new ArrayList<Long>(); var calls=new AtomicInteger(); var json=JsonMapper.builder().build();
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/translate",exchange->{
            int number=calls.incrementAndGet(); var input=json.readTree(exchange.getRequestBody().readAllBytes()).get("input").stringValue();
            reserved.add(ledgerRef.get().status().allowances().get(Allowance.INTEGRATION).reserved());
            if(number==1) Files.move(file,file.resolveSibling("closed-bundle.json"));
            String translated=number==1 ? "एक विराम" : input.substring(0,10)+" ने इंतज़ार किया।";
            byte[] bytes=json.writeValueAsBytes(Map.of("translated_text",translated,"source_language_code","en-IN","request_id","fictional-bundle"));
            exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();
        });server.start();
        try {
            var configured=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->"fictional-bundle-key",
                (session,ledger,key)->{ledgerRef.set(ledger);return PaidProcessing.authorisedFixture(session,ledger,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),key,Set.of(),Duration.ofSeconds(2)));},clock);
            try(var processing=configured.processing()) {
                var result=processing.translate(UUID.randomUUID(),new Translator.Request("Bo waited.",Language.EN_IN,Language.HI_IN,"A Pause",List.of("Bo")));
                assertEquals("Bo ने इंतज़ार किया।",result.text());assertEquals("एक विराम",result.title());
                assertEquals(List.of(25L,25L),reserved);assertEquals(2,calls.get());
                assertEquals(1,ledgerRef.get().status().operationCount());assertFalse(ledgerRef.get().status().stopped());
            }
        } finally {server.stop(0);}
    }
    @Test void mockAndLocalIgnoreSessionArgumentsWithoutOpeningFilesOrReadingKeys() {
        for(String profile:List.of("mock","local")) {
            var result=configure(profile,new String[]{"--live-session=/nonexistent/never-read.json"},true);
            assertEquals("OFFLINE_PROFILE",result.code());assertFalse(result.processing().configured());
        }
        assertEquals(0,keyReads.get());assertEquals(0,factories.get());
    }
    @Test void environmentPresenceAloneAndMalformedOrRepeatedArgumentsCannotEnableAnything() {
        for(String[] args:List.of(new String[]{},new String[]{"--live-session"},new String[]{"--live-session="},new String[]{"--live-session=/one","--live-session=/two"}))
            assertFalse(configure("sarvam",args,true).processing().configured());
        assertEquals(0,keyReads.get());assertEquals(0,factories.get());
    }
    @Test void absentOperatorUnapprovedFileAndMissingFileNeverReadAProviderKey() throws Exception {
        assertEquals("LIVE_OPERATOR_REQUIRED",configure("sarvam",new String[]{"--live-session=/not-read"},false).code());
        assertEquals("LIVE_APPROVAL_REQUIRED",configure("sarvam",new String[]{"--live-session="+session(false)},true).code());
        assertEquals("LIVE_SESSION_INVALID",configure("sarvam",new String[]{"--live-session="+temporary.resolve("absent")},true).code());
        assertEquals(0,keyReads.get());assertEquals(0,factories.get());
    }
    @Test void onlyAnApprovedFileIntactLedgerAndExplicitKeyReachTheInjectedLoopbackFactory() throws Exception {
        Path file=session(true);AtomicInteger calls=new AtomicInteger();
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/translate",exchange->{calls.incrementAndGet();exchange.getRequestBody().readAllBytes();byte[] result="{\"translated_text\":\"उसने प्रस्ताव नहीं भेजा।\"}".getBytes(StandardCharsets.UTF_8);exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,result.length);exchange.getResponseBody().write(result);exchange.close();});server.start();
        try {
            var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->{keyReads.incrementAndGet();return "fictional-session-credential";},
                (session,ledger,key)->{factories.incrementAndGet();return PaidProcessing.authorisedFixture(session,ledger,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),key,Set.of(),Duration.ofSeconds(1)));},clock);
            try(var processing=result.processing()) {
                assertEquals("LIVE_SESSION_READY",result.code());assertTrue(processing.available());assertFalse(processing.supports(Service.STORY));assertFalse(processing.supports(Service.NARRATION));assertFalse(processing.directionEnabled());
                assertEquals(1,keyReads.get());assertEquals(1,factories.get());assertEquals(0,calls.get());
                assertEquals("उसने प्रस्ताव नहीं भेजा।",processing.translate(UUID.randomUUID(),new Translator.Request("He did not send the proposal.",Language.EN_IN,Language.HI_IN)).text());
                assertEquals(1,calls.get());Files.writeString(file,Files.readString(file)+" ");assertFalse(processing.available());
                assertEquals("LIVE_SESSION_ENDED",assertThrows(StoryFailure.class,()->processing.translate(UUID.randomUUID(),new Translator.Request("Fictional.",Language.EN_IN,Language.HI_IN))).code());
                assertEquals(1,calls.get());
            }
        } finally {server.stop(0);}
    }
    @Test void anApprovedSessionWithAMissingKeyStillConstructsNoClient() throws Exception {
        Path file=session(true);
        var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->null,
            (session,ledger,key)->{factories.incrementAndGet();throw new AssertionError("No client without a key.");},clock);
        assertEquals("LIVE_KEY_NOT_CONFIGURED",result.code());assertFalse(result.processing().configured());assertEquals(0,factories.get());
        // A failed setup released the ledger lock for an explicit later attempt.
        try(var ledger=LiveSession.load(file,clock).openLedger()) {assertEquals(0,ledger.status().operationCount());}
    }
    @Test void closingTheGrantAfterReservationAllowsTheOneInflightTranslationToFinish() throws Exception {
        Path file=session(true);var calls=new AtomicInteger();var ledgerRef=new java.util.concurrent.atomic.AtomicReference<SpendingLedger>();
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/translate",exchange->{
            calls.incrementAndGet();exchange.getRequestBody().readAllBytes();
            Files.move(file,file.resolveSibling("closed-session.json"));
            byte[] bytes="{\"translated_text\":\"काल्पनिक यात्री ने प्रस्ताव नहीं भेजा।\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();
        });server.start();
        try {
            var configured=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->"fictional-grant-close-key",
                (session,ledger,key)->{ledgerRef.set(ledger);return PaidProcessing.authorisedFixture(session,ledger,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),key,Set.of(),Duration.ofSeconds(2)));},clock);
            try(var processing=configured.processing()) {
                String source=("Fictional fixture. "+"A lantern waited by the window. ".repeat(30)).substring(0,698);
                assertEquals("काल्पनिक यात्री ने प्रस्ताव नहीं भेजा।",processing.translate(UUID.randomUUID(),new Translator.Request(source,Language.EN_IN,Language.HI_IN)).text());
                assertFalse(processing.available());assertEquals(1,calls.get());
                var state=ledgerRef.get().status();assertFalse(state.stopped());assertEquals(1,state.operationCount());assertEquals(698,state.allowances().get(Allowance.INTEGRATION).reserved());
                assertEquals("LIVE_SESSION_ENDED",assertThrows(StoryFailure.class,()->processing.translate(UUID.randomUUID(),new Translator.Request("Fictional.",Language.EN_IN,Language.HI_IN))).code());assertEquals(1,calls.get());
            }
        } finally {server.stop(0);}
    }
    @Test void missingLedgerStopsBeforeKeyAccessOrClientConstruction() throws Exception {
        Path file=session(true);Files.delete(temporary.resolve("volume/budget.mv.db"));
        assertEquals("LIVE_CONFIGURATION_UNAVAILABLE",configure("sarvam",new String[]{"--live-session="+file},true).code());
        assertEquals(0,keyReads.get());assertEquals(0,factories.get());
    }
    @Test void aStoppedBudgetStillStopsBeforeAnyKeyReadOrClientConstruction() throws Exception {
        Path file=session(true);try(var ledger=LiveSession.load(file,clock).openLedger()){ledger.stop(null,StopReason.UNCERTAIN_DEBIT);}
        assertEquals("LIVE_LEDGER_UNAVAILABLE",configure("sarvam",new String[]{"--live-session="+file},true).code());assertEquals(0,keyReads.get());assertEquals(0,factories.get());
    }
    @Test void anExplicitOneOperationSessionRejectsAnotherCheapTranslationEvenWithoutWatcherRevocation() throws Exception {
        Path file=session(true);var json=JsonMapper.builder().build();var fields=json.readTree(Files.readAllBytes(file));
        ((tools.jackson.databind.node.ObjectNode)fields).put("baselineOperationCount",0).put("operationLimit",1);Files.write(file,json.writeValueAsBytes(fields));
        var calls=new AtomicInteger();HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/translate",exchange->{calls.incrementAndGet();exchange.getRequestBody().readAllBytes();byte[] result="{\"translated_text\":\"काल्पनिक।\"}".getBytes(StandardCharsets.UTF_8);exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,result.length);exchange.getResponseBody().write(result);exchange.close();});server.start();
        try {
            var result=LiveStartup.configure("sarvam",new String[]{"--live-session="+file},true,()->"fictional-one-operation-key",
                (session,ledger,key)->PaidProcessing.authorisedFixture(session,ledger,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),key,Set.of(),Duration.ofSeconds(2))),clock);
            try(var processing=result.processing()) {
                var request=new Translator.Request("Fictional.",Language.EN_IN,Language.HI_IN);assertEquals("काल्पनिक।",processing.translate(UUID.randomUUID(),request).text());
                assertTrue(Files.exists(file));assertFalse(processing.available());assertEquals("SESSION_OPERATION_LIMIT",assertThrows(StoryFailure.class,()->processing.translate(UUID.randomUUID(),request)).code());assertEquals(1,calls.get());
            }
        } finally {server.stop(0);}
    }
}

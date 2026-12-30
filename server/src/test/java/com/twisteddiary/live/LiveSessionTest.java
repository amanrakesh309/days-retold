package com.twisteddiary.live;

import static org.junit.jupiter.api.Assertions.*;
import com.twisteddiary.budget.*;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class LiveSessionTest {
    @TempDir Path temporary;
    private static final Instant NOW = Instant.parse("2026-12-25T14:00:00Z");
    private final Clock clock = Clock.fixed(NOW, ZoneOffset.UTC);
    private Map<String,Object> draft() throws Exception {
        Map<String,Object> one = Map.of("numeratorSubunits",1,"denominatorUnits",1,"minimumSubunits",0);
        Map<String,Object> fields = new LinkedHashMap<>();
        fields.put("schemaVersion",1);fields.put("approved",true);fields.put("sessionId",UUID.randomUUID().toString());
        fields.put("issuedAt",NOW.toString());fields.put("expiresAt",NOW.plusSeconds(3600).toString());fields.put("allowance","INTEGRATION");
        fields.put("databaseBase",temporary.resolve("volume/spending").toString());fields.put("anchor",temporary.resolve("independent/anchor").toString());fields.put("ledgerId",UUID.randomUUID().toString());
        fields.put("baselineReservedSubunits",0);fields.put("sessionLimitSubunits",10000);fields.put("services",List.of("STORY","TRANSCRIPTION","TRANSLATION"));
        fields.put("pricesConfirmed",true);fields.put("priceReview","Fictional rates for loopback-only testing.");
        fields.put("rates",Map.of("storyInput",one,"storyOutput",one,"transcription",one,"translation",one));return fields;
    }
    private Path write(Map<String,Object> fields) throws Exception {
        Path path=temporary.resolve("session.json");Files.write(path,JsonMapper.builder().build().writeValueAsBytes(fields));
        Files.setPosixFilePermissions(path,PosixFilePermissions.fromString("rw-------"));return path;
    }
    private Map<String,Object> flashDraft() throws Exception {
        var fields=draft();fields.put("schemaVersion",2);fields.put("services",List.of("STORY","TRANSCRIPTION","TRANSLATION","NARRATION"));
        fields.put("narration",Map.of("model","bulbul:v4-flash","catalogueRevision","sarvam-catalogue-2026-12-28","voices",List.of(Map.of("speaker","anand_hi_documentary","language","hi-IN"))));
        var rates=new LinkedHashMap<String,Object>((Map<String,Object>)fields.get("rates"));rates.put("narrationFlash",Map.of("numeratorSubunits",4000000,"denominatorUnits",1000,"minimumSubunits",0));fields.put("rates",rates);return fields;
    }
    private Map<String,Object> writerDraft() throws Exception {
        var fields = draft();
        fields.put("schemaVersion", 3); fields.put("writerTranscription", true);
        fields.put("services", List.of("TRANSCRIPTION"));
        fields.put("sessionLimitSubunits", 10_000_000);
        fields.put("baselineOperationCount", 0); fields.put("operationLimit", 128);
        fields.put("expiresAt", NOW.plus(Duration.ofDays(30)).toString());
        return fields;
    }
    @Test void comparisonSamplingRequiresAnExplicitStoryGrantAndDefaultsOff() throws Exception {
        var fields = draft(); assertFalse(LiveSession.load(write(fields), clock).storyComparison());
        fields.put("storyComparison", true); assertTrue(LiveSession.load(write(fields), clock).storyComparison());
        fields.put("storyComparison", "true"); assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(fields), clock));
        var writer = writerDraft(); writer.put("storyComparison", true);
        assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(writer), clock));
    }
    @Test void hostedWriterGrantIsTranscriptionOnlyAndBoundedToTenCreditsAndThirtyDays() throws Exception {
        var fields = writerDraft(); var session = LiveSession.load(write(fields), clock);
        assertTrue(session.writerTranscription()); assertEquals(Set.of(Service.TRANSCRIPTION), session.services());
        assertEquals(10_000_000, session.absoluteCeiling()); assertEquals(128, session.operationCeiling());
        fields.put("sessionLimitSubunits", 10_000_001); assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(fields), clock));
        var tooLong = writerDraft(); tooLong.put("expiresAt", NOW.plus(Duration.ofDays(30)).plusSeconds(1).toString());
        assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(tooLong), clock));
    }
    @Test void writerGrantCannotEnableAnotherServiceOrChangeAnOlderApproval() throws Exception {
        for (var services : List.of(List.of("STORY"), List.of("TRANSLATION"), List.of("TRANSCRIPTION", "TRANSLATION"))) {
            var fields = writerDraft(); fields.put("services", services);
            assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(fields), clock));
        }
        var fields = writerDraft(); fields.put("schemaVersion", 1);
        assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(fields), clock));
        fields.put("schemaVersion", 3); fields.put("writerTranscription", false);
        assertThrows(LiveSessionFailure.class, () -> LiveSession.load(write(fields), clock));
    }
    @Test void flashRequiresAnExplicitNewSchemaCataloguePairAndRate() throws Exception {
        var fields=flashDraft();var session=LiveSession.load(write(fields),clock);
        assertTrue(session.services().contains(Service.NARRATION));assertEquals("bulbul:v4-flash",session.narrationModel());
        assertEquals(1,session.narrationVoices().size());assertEquals(400000,session.prices().charge(Service.NARRATION,100));
        fields.put("schemaVersion",1);assertEquals("NARRATION_NOT_VERIFIED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
        var missingRate=flashDraft();((Map<String,Object>)missingRate.get("rates")).remove("narrationFlash");
        assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(missingRate),clock));
    }
    @Test void proUnknownVoicesWrongLanguageAndUnreviewedCatalogueStayDisabled() throws Exception {
        for(var narration:List.of(
                Map.of("model","bulbul:v4-pro","catalogueRevision","sarvam-catalogue-2026-12-28","voices",List.of(Map.of("speaker","anand_hi_documentary","language","hi-IN"))),
                Map.of("model","bulbul:v4-flash","catalogueRevision","unknown","voices",List.of(Map.of("speaker","anand_hi_documentary","language","hi-IN"))),
                Map.of("model","bulbul:v4-flash","catalogueRevision","sarvam-catalogue-2026-12-28","voices",List.of(Map.of("speaker","invented_voice","language","hi-IN"))),
                Map.of("model","bulbul:v4-flash","catalogueRevision","sarvam-catalogue-2026-12-28","voices",List.of(Map.of("speaker","anand_hi_documentary","language","en-IN"))))) {
            var fields=flashDraft();fields.put("narration",narration);
            assertEquals("NARRATION_NOT_VERIFIED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
        }
    }
    @Test void approvedPrivateFileHasOnlyExplicitServicesAndAnAbsoluteCeiling() throws Exception {
        var fields=draft();var session=LiveSession.load(write(fields),clock);
        assertTrue(session.active());assertEquals(10000,session.absoluteCeiling());
        assertEquals(Set.of(Service.STORY,Service.TRANSCRIPTION,Service.TRANSLATION),session.services());
        assertEquals("LIVE_SERVICE_NOT_APPROVED",assertThrows(LiveSessionFailure.class,()->session.require(Service.NARRATION)).code());
    }
    @Test void explicitOperationCountIsBoundedAndBothFieldsAreRequiredTogether() throws Exception {
        var fields=draft();fields.put("baselineOperationCount",2);fields.put("operationLimit",1);
        assertEquals(3,LiveSession.load(write(fields),clock).operationCeiling());
        fields.remove("operationLimit");assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
        fields.put("operationLimit",0);assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
        fields.put("operationLimit",Long.MAX_VALUE);assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
    }
    @Test void approvalAndConfirmedRatesAreIndependentlyRequired() throws Exception {
        var fields=draft();fields.put("approved",false);
        assertEquals("LIVE_APPROVAL_REQUIRED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
        fields.put("approved",true);fields.put("pricesConfirmed",false);
        assertEquals("LIVE_PRICES_NOT_CONFIRMED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
    }
    @Test void unconfirmedNarrationAndDemonstrationFundsCannotBeEnabled() throws Exception {
        var fields=draft();fields.put("services",List.of("NARRATION"));
        assertEquals("NARRATION_NOT_VERIFIED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
        fields.put("services",List.of("STORY"));fields.put("allowance","DEMONSTRATION");
        assertEquals("LIVE_ALLOWANCE_NOT_APPROVED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock)).code());
    }
    @Test void expiryModificationOrRemovalRevokesTheLoadedSession() throws Exception {
        var fields=draft();Path path=write(fields);LiveSession session=LiveSession.load(path,clock);
        assertFalse(LiveSession.load(path,Clock.fixed(NOW.plusSeconds(3599),ZoneOffset.UTC)).expiresAt().isBefore(NOW));
        assertEquals("LIVE_SESSION_EXPIRED",assertThrows(LiveSessionFailure.class,()->LiveSession.load(path,Clock.fixed(NOW.plusSeconds(3600),ZoneOffset.UTC))).code());
        Files.writeString(path,Files.readString(path)+" ");assertFalse(session.active());
        session=LiveSession.load(path,clock);Files.delete(path);assertFalse(session.active());
    }
    @Test void aRunningSessionExpiresWithoutRestartOrReload() throws Exception {
        var now=new java.util.concurrent.atomic.AtomicReference<>(NOW);
        Clock changing=new Clock(){public java.time.ZoneId getZone(){return ZoneOffset.UTC;}public Clock withZone(java.time.ZoneId zone){return this;}public Instant instant(){return now.get();}};
        var session=LiveSession.load(write(draft()),changing);assertTrue(session.active());
        now.set(NOW.plusSeconds(3600));assertFalse(session.active());
        assertEquals("LIVE_SESSION_ENDED",assertThrows(LiveSessionFailure.class,session::requireActive).code());
    }
    @Test void publicPermissionsSymlinksAndUnknownFieldsAreRejected() throws Exception {
        Path path=write(draft());Files.setPosixFilePermissions(path,PosixFilePermissions.fromString("rw-r--r--"));
        assertEquals("LIVE_SESSION_NOT_PRIVATE",assertThrows(LiveSessionFailure.class,()->LiveSession.load(path,clock)).code());
        write(draft());Path link=temporary.resolve("link.json");Files.createSymbolicLink(link,path);
        assertThrows(LiveSessionFailure.class,()->LiveSession.load(link,clock));
        var fields=draft();fields.put("apiKey","fictional-never-read-from-this-file");assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
        fields.remove("apiKey");fields.put("upstream","https://example.invalid");assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
    }
    @Test void malformedDuplicateOrUnboundedApprovalCannotLoad() throws Exception {
        var fields=draft();fields.put("sessionLimitSubunits",30_000_001);assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(fields),clock));
        var longSession=draft();longSession.put("expiresAt",NOW.plusSeconds(7201).toString());assertThrows(LiveSessionFailure.class,()->LiveSession.load(write(longSession),clock));
        Path path=write(draft());Files.writeString(path,Files.readString(path).replace("\"approved\":true","\"approved\":true,\"approved\":true"));assertThrows(LiveSessionFailure.class,()->LiveSession.load(path,clock));
    }
    @Test void preexistingLedgerIdentityIsRequiredAndOpenDoesNotProvisionOne() throws Exception {
        var fields=draft();Path path=write(fields);assertThrows(BudgetFailure.class,()->LiveSession.load(path,clock).openLedger());
        assertFalse(Files.exists(temporary.resolve("volume/spending.mv.db")));
        Files.createDirectories(temporary.resolve("volume"));Files.createDirectories(temporary.resolve("independent"));
        UUID id=BudgetProvisioner.provision(temporary.resolve("volume/spending"),temporary.resolve("independent/anchor"));fields.put("ledgerId",id.toString());
        try(var ledger=LiveSession.load(write(fields),clock).openLedger()) {assertEquals(0,ledger.status().operationCount());}
    }
}

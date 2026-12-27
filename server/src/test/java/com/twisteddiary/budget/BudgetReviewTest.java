package com.twisteddiary.budget;

import static org.junit.jupiter.api.Assertions.*;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.sql.DriverManager;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class BudgetReviewTest {
    @TempDir Path directory;
    private static final Instant NOW=Instant.parse("2026-12-25T22:00:00Z");
    private final Clock clock=Clock.fixed(NOW,ZoneOffset.UTC);
    private final JsonMapper json=JsonMapper.builder().build();
    private Path database,anchor,file;
    private UUID ledgerId;
    private Map<String,Object> setup() throws Exception {
        database=Files.createDirectory(directory.resolve("volume")).resolve("spending");anchor=Files.createDirectory(directory.resolve("independent")).resolve("anchor");
        ledgerId=BudgetProvisioner.provision(database,anchor);
        try(var ledger=SpendingLedger.open(database,anchor,ledgerId)) {
            UUID story=UUID.randomUUID(),translation=UUID.randomUUID();
            ledger.reserve(story,Allowance.INTEGRATION,Service.STORY,142940);ledger.complete(story);
            ledger.reserve(translation,Allowance.INTEGRATION,Service.TRANSLATION,2792000);ledger.stop(translation,StopReason.UNCERTAIN_DEBIT);
        }
        var fields=new LinkedHashMap<String,Object>();fields.put("schemaVersion",1);fields.put("approved",true);fields.put("decision","RETAIN_ALL_RESERVATIONS");fields.put("reviewId",UUID.randomUUID().toString());
        fields.put("issuedAt",NOW.minusSeconds(1).toString());fields.put("expiresAt",NOW.plusSeconds(600).toString());fields.put("databaseBase",database.toString());fields.put("anchor",anchor.toString());fields.put("ledgerId",ledgerId.toString());
        fields.put("expectedSequence",4);fields.put("expectedOperations",2);fields.put("integrationReservedSubunits",2934940);fields.put("betaReservedSubunits",0);fields.put("demoReservedSubunits",0);fields.put("expectedStopReason","UNCERTAIN_DEBIT");
        file=directory.resolve("review.json");return fields;
    }
    private void write(Map<String,Object> fields) throws Exception {Files.write(file,json.writeValueAsBytes(fields));Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));}
    private void stillStopped() {
        try(var ledger=SpendingLedger.open(database,anchor,ledgerId)) {var s=ledger.status();assertTrue(s.stopped());assertEquals(2934940,s.allowances().get(Allowance.INTEGRATION).reserved());assertEquals(2,s.operationCount());}
    }
    @Test void unapprovedOrCheckOnlyReviewNeverChangesTheBudgetOrCreatesAReceipt() throws Exception {
        var fields=setup();fields.put("approved",false);write(fields);byte[] before=Files.readAllBytes(anchor);
        assertEquals("BUDGET_REVIEW_APPROVAL_REQUIRED_NO_MUTATION",BudgetReview.run(file,false,clock));
        assertEquals("BUDGET_REVIEW_APPROVAL_REQUIRED",assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock)).code());
        fields.put("approved",true);write(fields);assertEquals("BUDGET_REVIEW_METADATA_READY_NO_MUTATION",BudgetReview.run(file,false,clock));
        assertArrayEquals(before,Files.readAllBytes(anchor));assertFalse(Files.exists(directory.resolve("budget-review-receipt.json")));stillStopped();
    }
    @Test void explicitReviewRetainsAmountsAndUncertainOperationsAcrossRestartAndCannotReplay() throws Exception {
        write(setup());assertEquals("BUDGET_REVIEW_APPLIED_RETAINED_ALL_RESERVATIONS",BudgetReview.run(file,true,clock));
        assertEquals("5",Files.readAllLines(anchor).get(2));
        try(var ledger=SpendingLedger.open(database,anchor,ledgerId)) {
            var s=ledger.status();assertFalse(s.stopped());assertEquals(2,s.operationCount());assertEquals(2934940,s.allowances().get(Allowance.INTEGRATION).reserved());
            assertEquals(0,s.allowances().get(Allowance.BETA).reserved());assertEquals(0,s.allowances().get(Allowance.DEMONSTRATION).reserved());
        }
        try(var connection=DriverManager.getConnection(SpendingLedger.url(database,true),"sa","");var statement=connection.createStatement();var rows=statement.executeQuery("SELECT state,amount FROM operations WHERE service='TRANSLATION'")) {
            assertTrue(rows.next());assertEquals("UNCERTAIN",rows.getString(1));assertEquals(2792000,rows.getLong(2));
        }
        assertEquals("BUDGET_REVIEW_ALREADY_ATTEMPTED",assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock)).code());
    }
    @Test void staleExpectedAmountsCannotReleaseThePause() throws Exception {
        var fields=setup();fields.put("integrationReservedSubunits",142940);write(fields);
        assertEquals("BUDGET_REVIEW_STALE",assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock)).code());stillStopped();
        assertTrue(Files.exists(directory.resolve("budget-review-receipt.json")));
    }
    @Test void otherStopReasonsAndChangedSequencesCannotBeOverridden() throws Exception {
        var fields=setup();write(fields);
        try(var ledger=SpendingLedger.open(database,anchor,ledgerId)){ledger.stop(null,StopReason.PAYMENT_REQUIRED);}
        assertEquals("BUDGET_REVIEW_STALE",assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock)).code());stillStopped();
    }
    @Test void expiredPublicSymlinkedOrUnknownFieldApprovalsDoNotMutateAnything() throws Exception {
        var fields=setup();fields.put("expiresAt",NOW.toString());write(fields);
        assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock));
        fields.put("expiresAt",NOW.plusSeconds(600).toString());fields.put("apiKey","fictional-forbidden-field");write(fields);assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock));
        fields.remove("apiKey");write(fields);Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-r--r--"));assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,clock));
        write(fields);Path link=directory.resolve("linked.json");Files.createSymbolicLink(link,file);assertThrows(BudgetFailure.class,()->BudgetReview.run(link,true,clock));
        assertFalse(Files.exists(directory.resolve("budget-review-receipt.json")));stillStopped();
    }
    @Test void aReceiptWriteFailureRepausesWithoutReducingAnyReservation() throws Exception {
        write(setup());var ticks=new java.util.concurrent.atomic.AtomicInteger();
        Clock failing=new Clock(){public ZoneId getZone(){return ZoneOffset.UTC;}public Clock withZone(ZoneId zone){return this;}public Instant instant(){
            if(ticks.incrementAndGet()==2)try {Files.setPosixFilePermissions(directory.resolve("budget-review-receipt.json"),PosixFilePermissions.fromString("r--------"));}catch(Exception failure){throw new AssertionError(failure);}return NOW;
        }};
        assertThrows(BudgetFailure.class,()->BudgetReview.run(file,true,failing));stillStopped();assertEquals("6",Files.readAllLines(anchor).get(2));
    }
}

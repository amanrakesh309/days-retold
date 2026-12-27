package com.twisteddiary.budget;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.util.HashSet;
import java.sql.DriverManager;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class SpendingLedgerTest {
    @TempDir Path temporary;
    private Path database() throws Exception { return Files.createDirectories(temporary.resolve("volume")).resolve("spending"); }
    private Path anchor() throws Exception { return Files.createDirectories(temporary.resolve("independent")).resolve("anchor"); }

    @Test void oneOperationLimitIsAtomicEvenWhenMultipleCheapCallsFitTheMoneyCap() throws Exception {
        Path database=database(),anchor=anchor();UUID id=BudgetProvisioner.provision(database,anchor);
        try(var ledger=SpendingLedger.open(database,anchor,id);var workers=Executors.newFixedThreadPool(2)) {
            var start=new CountDownLatch(1);var accepted=new AtomicInteger();var rejected=new AtomicInteger();
            Runnable run=()->{try {start.await();UUID action=UUID.randomUUID();ledger.reserveWithin(action,Allowance.INTEGRATION,Service.TRANSLATION,1,1000,1);accepted.incrementAndGet();ledger.complete(action);}
                catch(BudgetFailure failure){assertEquals("SESSION_OPERATION_LIMIT",failure.code());rejected.incrementAndGet();}catch(InterruptedException failure){throw new AssertionError(failure);}};
            var first=workers.submit(run);var second=workers.submit(run);start.countDown();first.get();second.get();assertEquals(1,accepted.get());assertEquals(1,rejected.get());
        }
        try(var ledger=SpendingLedger.open(database,anchor,id)) {
            assertEquals(1,ledger.status().operationCount());assertEquals(1,ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
            assertEquals("SESSION_OPERATION_LIMIT",assertThrows(BudgetFailure.class,()->ledger.reserveWithin(UUID.randomUUID(),Allowance.INTEGRATION,Service.TRANSLATION,1,1000,1)).code());
        }
    }

    @Test void smallerApprovedSessionCeilingIsAtomicAndSurvivesRestart() throws Exception {
        Path database=database(), anchor=anchor();UUID id=BudgetProvisioner.provision(database,anchor);
        try(var ledger=SpendingLedger.open(database,anchor,id);var executor=Executors.newFixedThreadPool(2)) {
            var start=new CountDownLatch(1);var accepted=new AtomicInteger();var rejected=new AtomicInteger();
            Runnable run=()->{try {start.await();UUID action=UUID.randomUUID();ledger.reserveWithin(action,Allowance.INTEGRATION,Service.STORY,600,1000);accepted.incrementAndGet();ledger.complete(action);}
                catch(BudgetFailure failure){assertEquals("BUDGET_EXHAUSTED",failure.code());rejected.incrementAndGet();}catch(InterruptedException failure){throw new AssertionError(failure);}};
            var one=executor.submit(run);var two=executor.submit(run);start.countDown();one.get();two.get();
            assertEquals(1,accepted.get());assertEquals(1,rejected.get());assertEquals(600,ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        }
        try(var ledger=SpendingLedger.open(database,anchor,id)) {
            assertEquals("BUDGET_EXHAUSTED",assertThrows(BudgetFailure.class,()->ledger.reserveWithin(UUID.randomUUID(),Allowance.INTEGRATION,Service.TRANSLATION,401,1000)).code());
            UUID action=UUID.randomUUID();ledger.reserveWithin(action,Allowance.INTEGRATION,Service.TRANSLATION,400,1000);ledger.complete(action);
            assertEquals(1000,ledger.status().allowances().get(Allowance.INTEGRATION).reserved());assertEquals(0,ledger.status().allowances().get(Allowance.DEMONSTRATION).reserved());
        }
    }

    @Test void completedReservationsSurviveRestartAndDoNotBorrowAnotherAllowance() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor), operation = UUID.randomUUID();
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            ledger.reserve(operation, Allowance.INTEGRATION, Service.STORY, 30_000_000);
            ledger.complete(operation);
            assertEquals("BUDGET_EXHAUSTED", assertThrows(BudgetFailure.class,
                () -> ledger.reserve(UUID.randomUUID(), Allowance.INTEGRATION, Service.STORY, 1)).code());
            assertEquals(0, ledger.status().allowances().get(Allowance.DEMONSTRATION).reserved());
        }
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            assertEquals(30_000_000, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
            assertEquals(20_000_000, ledger.status().allowances().get(Allowance.BETA).ceiling());
            assertEquals(40_000_000, ledger.status().allowances().get(Allowance.DEMONSTRATION).ceiling());
            assertEquals("DUPLICATE_OPERATION", assertThrows(BudgetFailure.class,
                () -> ledger.reserve(operation, Allowance.BETA, Service.NARRATION, 1)).code());
            assertEquals(1, ledger.status().operationCount());
        }
    }

    @Test void twoThreadsCannotDispatchWhenOnlyOneRequestFits() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id); var executor = Executors.newFixedThreadPool(2)) {
            CountDownLatch start = new CountDownLatch(1);
            AtomicInteger dispatched = new AtomicInteger(), rejected = new AtomicInteger();
            var first = executor.submit(() -> race(ledger, start, dispatched, rejected));
            var second = executor.submit(() -> race(ledger, start, dispatched, rejected));
            start.countDown(); first.get(); second.get();
            assertEquals(1, dispatched.get()); assertEquals(1, rejected.get());
            assertEquals(30_000_000, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
        }
    }
    private void race(SpendingLedger ledger, CountDownLatch start, AtomicInteger dispatched, AtomicInteger rejected) {
        try {
            start.await();
            UUID operation = UUID.randomUUID();
            ledger.reserve(operation, Allowance.INTEGRATION, Service.STORY, 30_000_000);
            dispatched.incrementAndGet(); ledger.complete(operation);
        } catch (BudgetFailure failure) {
            assertEquals("BUDGET_EXHAUSTED", failure.code()); rejected.incrementAndGet();
        } catch (InterruptedException interrupted) { throw new AssertionError(interrupted); }
    }

    @Test void normalOpenNeverCreatesMissingDatabaseOrAnchor() throws Exception {
        Path database = database(), anchor = anchor();
        assertThrows(BudgetFailure.class, () -> SpendingLedger.open(database, anchor, UUID.randomUUID()));
        assertFalse(Files.exists(Path.of(database + ".mv.db"))); assertFalse(Files.exists(anchor));
        UUID id = BudgetProvisioner.provision(database, anchor);
        Files.delete(anchor);
        assertThrows(BudgetFailure.class, () -> SpendingLedger.open(database, anchor, id));
        assertFalse(Files.exists(anchor));
    }

    @Test void unwritableFilesOrParentDisableReservationsWithoutRepairingPermissions() throws Exception {
        Path database=database(), anchor=anchor();
        UUID id=BudgetProvisioner.provision(database,anchor);
        for(Path path:new Path[]{Path.of(database+".mv.db"),anchor}) {
            var original=Files.getPosixFilePermissions(path);
            var readOnly=new HashSet<>(original);
            readOnly.removeAll(java.util.Set.of(PosixFilePermission.OWNER_WRITE,PosixFilePermission.GROUP_WRITE,PosixFilePermission.OTHERS_WRITE));
            try {
                Files.setPosixFilePermissions(path,readOnly);
                assertFalse(Files.isWritable(path));
                assertThrows(BudgetFailure.class,()->SpendingLedger.open(database,anchor,id));
                assertEquals(readOnly,Files.getPosixFilePermissions(path));
            } finally {Files.setPosixFilePermissions(path,original);}
        }
        try(SpendingLedger ledger=SpendingLedger.open(database,anchor,id)) {
            Path parent=anchor.getParent();var original=Files.getPosixFilePermissions(parent);var readOnly=new HashSet<>(original);
            readOnly.removeAll(java.util.Set.of(PosixFilePermission.OWNER_WRITE,PosixFilePermission.GROUP_WRITE,PosixFilePermission.OTHERS_WRITE));
            try {
                Files.setPosixFilePermissions(parent,readOnly);
                assertEquals("SPENDING_UNAVAILABLE",assertThrows(BudgetFailure.class,
                        ()->ledger.reserve(UUID.randomUUID(),Allowance.INTEGRATION,Service.STORY,1)).code());
                assertFalse(ledger.status().available());
            } finally {Files.setPosixFilePermissions(parent,original);}
        }
    }

    @Test void aReplacementLedgerCannotReuseTheExpectedIdentity() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        assertThrows(BudgetFailure.class, () -> SpendingLedger.open(database, anchor, UUID.randomUUID()));
        assertThrows(BudgetFailure.class, () -> BudgetProvisioner.provision(database, anchor));
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            assertTrue(ledger.status().available());
        }
    }

    @Test void restoringAnEarlierDatabaseCannotRestoreItsAllowance() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        byte[] oldDatabase = Files.readAllBytes(Path.of(database + ".mv.db"));
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            UUID operation = UUID.randomUUID();
            ledger.reserve(operation, Allowance.BETA, Service.NARRATION, 5_000_000); ledger.complete(operation);
        }
        Files.write(Path.of(database + ".mv.db"), oldDatabase);
        assertThrows(BudgetFailure.class, () -> SpendingLedger.open(database, anchor, id));
    }

    @Test void resettingOnlyTheStoredCounterIsDetected() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            UUID operation = UUID.randomUUID();
            ledger.reserve(operation, Allowance.INTEGRATION, Service.TRANSLATION, 900_000); ledger.complete(operation);
        }
        try (var connection = DriverManager.getConnection("jdbc:h2:file:" + database + ";IFEXISTS=TRUE", "sa", "");
             var statement = connection.createStatement()) {
            statement.executeUpdate("UPDATE allowances SET reserved = 0 WHERE name = 'INTEGRATION'");
        }
        assertThrows(BudgetFailure.class, () -> SpendingLedger.open(database, anchor, id));
    }

    @Test void uncompletedReservationAfterRestartStopsAllNewCharges() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            ledger.reserve(UUID.randomUUID(), Allowance.BETA, Service.NARRATION, 2_000_000);
        }
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            assertTrue(ledger.status().stopped());
            assertEquals(2_000_000, ledger.status().allowances().get(Allowance.BETA).reserved());
            assertEquals("SPENDING_STOPPED", assertThrows(BudgetFailure.class,
                () -> ledger.reserve(UUID.randomUUID(), Allowance.DEMONSTRATION, Service.STORY, 1)).code());
        }
    }

    @Test void paymentRequiredOrUncertainCancellationRetainsReservationAndStopsGlobally() throws Exception {
        for (StopReason reason : new StopReason[]{StopReason.PAYMENT_REQUIRED, StopReason.UNCERTAIN_DEBIT}) {
            Path directory = Files.createDirectories(temporary.resolve(reason.name()));
            Path database = Files.createDirectories(directory.resolve("volume")).resolve("budget");
            Path anchor = Files.createDirectories(directory.resolve("anchor")).resolve("state");
            UUID id = BudgetProvisioner.provision(database, anchor), operation = UUID.randomUUID();
            try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
                ledger.reserve(operation, Allowance.INTEGRATION, Service.TRANSCRIPTION, 3_000_000);
                ledger.stop(operation, reason);
                assertEquals(3_000_000, ledger.status().allowances().get(Allowance.INTEGRATION).reserved());
                assertThrows(BudgetFailure.class,
                    () -> ledger.reserve(UUID.randomUUID(), Allowance.DEMONSTRATION, Service.STORY, 1));
            }
            try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
                assertTrue(ledger.status().stopped()); assertEquals(reason.name(), ledger.status().reason());
            }
        }
    }

    @Test void deletedVolumeDuringTheProcessCannotDispatchAgain() throws Exception {
        Path database = database(), anchor = anchor();
        UUID id = BudgetProvisioner.provision(database, anchor);
        try (SpendingLedger ledger = SpendingLedger.open(database, anchor, id)) {
            Files.delete(Path.of(database + ".mv.db"));
            assertThrows(BudgetFailure.class,
                () -> ledger.reserve(UUID.randomUUID(), Allowance.INTEGRATION, Service.STORY, 1));
            assertFalse(ledger.status().available());
        }
    }
}

package com.twisteddiary.budget;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.channels.FileLock;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.EnumMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Embedded spending metadata only. There is deliberately no refund, reset, retry or content API. */
public final class SpendingLedger implements AutoCloseable {
    public static final long SUBUNITS_PER_CREDIT = 1_000_000;
    public record Reservation(UUID operationId, Allowance allowance, Service service, long amount) {}
    public record AllowanceStatus(long ceiling, long reserved) {}
    public record Status(boolean available, boolean stopped, String reason,
                         Map<Allowance, AllowanceStatus> allowances, long operationCount) {}
    /** Internal admission predicate; never exposes the pinned identity through the public API. */
    public synchronized boolean identifies(UUID expected) { return expectedId.equals(expected) && status().available(); }
    private record Snapshot(long sequence, boolean stopped, String reason,
                            Map<Allowance, AllowanceStatus> allowances, long operationCount, long pending) {}
    @FunctionalInterface private interface Change { void apply() throws SQLException; }
    private final Path databaseFile;
    private final Path anchor;
    private final UUID expectedId;
    private final Connection connection;
    private final FileChannel anchorChannel;
    private final FileLock anchorLock;
    private final Object databaseKey;
    private final Object anchorKey;
    private boolean available = true;
    private boolean closed;

    private SpendingLedger(Path databaseBase, Path anchor, UUID expectedId, Connection connection,
                           FileChannel channel, FileLock lock) throws IOException {
        this.databaseFile = databaseFile(databaseBase); this.anchor = anchor; this.expectedId = expectedId;
        this.connection = connection; this.anchorChannel = channel; this.anchorLock = lock;
        this.databaseKey = fileKey(databaseFile); this.anchorKey = fileKey(anchor);
    }

    public static SpendingLedger open(Path databaseBase, Path anchor, UUID expectedId) {
        Connection connection = null; FileChannel channel = null; FileLock lock = null;
        try {
            Path base = validBase(databaseBase), checkedAnchor = validAnchor(base, anchor);
            Objects.requireNonNull(expectedId);
            requireWritable(databaseFile(base)); requireWritable(checkedAnchor);
            channel = FileChannel.open(checkedAnchor, StandardOpenOption.READ, StandardOpenOption.WRITE);
            lock = channel.tryLock();
            if (lock == null) throw unavailable();
            connection = DriverManager.getConnection(url(base, true), "sa", "");
            SpendingLedger ledger = new SpendingLedger(base, checkedAnchor, expectedId, connection, channel, lock);
            Snapshot snapshot = ledger.checkedSnapshot();
            if (snapshot.pending() > 0) {
                ledger.mutate(() -> {
                    try (var statement = ledger.connection.createStatement()) {
                        statement.executeUpdate("UPDATE operations SET state='UNCERTAIN' WHERE state='RESERVED'");
                    }
                    ledger.setStopped(StopReason.UNCERTAIN_DEBIT);
                });
            }
            return ledger;
        } catch (Exception failure) {
            quietlyClose(connection); quietlyClose(lock); quietlyClose(channel);
            throw unavailable();
        }
    }

    /** The returned reservation has been durably committed and anchored before provider dispatch is permitted. */
    public synchronized Reservation reserve(UUID operation, Allowance allowance, Service service, long amount) {
        return reserveWithin(operation, allowance, service, amount, allowance == null ? 0 : allowance.ceiling());
    }

    /** Session approval pins an absolute total; restarting never replenishes this ceiling. */
    public synchronized Reservation reserveWithin(UUID operation, Allowance allowance, Service service, long amount, long absoluteCeiling) {
        return reserveWithin(operation,allowance,service,amount,absoluteCeiling,Long.MAX_VALUE);
    }

    /** Both the money and explicit one-session operation limits are checked under the same ledger lock. */
    public synchronized Reservation reserveWithin(UUID operation, Allowance allowance, Service service, long amount, long absoluteCeiling, long operationCeiling) {
        if (operation == null || allowance == null || service == null || amount <= 0) throw new BudgetFailure("INVALID_COST", 400);
        if (absoluteCeiling <= 0 || absoluteCeiling > allowance.ceiling() || operationCeiling <= 0) throw new BudgetFailure("INVALID_COST", 400);
        Snapshot before = checkedSnapshot();
        try (var query = connection.prepareStatement("SELECT 1 FROM operations WHERE operation_id=?")) {
            query.setObject(1, operation);
            try (var rows = query.executeQuery()) { if (rows.next()) throw new BudgetFailure("DUPLICATE_OPERATION", 409); }
        } catch (SQLException failure) { throw failed(); }
        if (before.stopped()) throw new BudgetFailure("SPENDING_STOPPED", 503);
        if (before.operationCount() >= operationCeiling) throw new BudgetFailure("SESSION_OPERATION_LIMIT",503);
        mutate(() -> {
            try (var insert = connection.prepareStatement("INSERT INTO operations(operation_id,allowance,service,amount,created_at,state) VALUES (?,?,?,?,CURRENT_TIMESTAMP,'RESERVED')")) {
                insert.setObject(1, operation); insert.setString(2, allowance.name());
                insert.setString(3, service.name()); insert.setLong(4, amount); insert.executeUpdate();
            }
            try (var update = connection.prepareStatement("UPDATE allowances SET reserved=reserved+? WHERE name=? AND reserved<=LEAST(ceiling,?)-?")) {
                update.setLong(1, amount); update.setString(2, allowance.name());
                update.setLong(3, absoluteCeiling); update.setLong(4, amount);
                if (update.executeUpdate() != 1) throw new BudgetFailure("BUDGET_EXHAUSTED", 503);
            }
        });
        return new Reservation(operation, allowance, service, amount);
    }

    /** Completion retains the full bound; lowering charges requires a separately reviewed reconciliation process. */
    public synchronized void complete(UUID operation) {
        Objects.requireNonNull(operation);
        checkedSnapshot();
        mutate(() -> {
            try (var update = connection.prepareStatement("UPDATE operations SET state='COMPLETED' WHERE operation_id=? AND state='RESERVED'")) {
                update.setObject(1, operation);
                if (update.executeUpdate() != 1) throw new BudgetFailure("OPERATION_UNAVAILABLE", 503);
            }
        });
    }

    /** A null operation pauses globally for operator review; a dispatched operation remains fully charged. */
    public synchronized void stop(UUID operation, StopReason reason) {
        Objects.requireNonNull(reason); checkedSnapshot();
        mutate(() -> {
            if (operation != null) {
                try (var update = connection.prepareStatement("UPDATE operations SET state='UNCERTAIN' WHERE operation_id=?")) {
                    update.setObject(1, operation);
                    if (update.executeUpdate() != 1) throw new BudgetFailure("OPERATION_UNAVAILABLE", 503);
                }
            }
            setStopped(reason);
        });
    }

    public synchronized Status status() {
        try {
            Snapshot snapshot = checkedSnapshot();
            return new Status(true, snapshot.stopped(), snapshot.reason(), snapshot.allowances(), snapshot.operationCount());
        } catch (BudgetFailure failure) {
            return new Status(false, true, "SPENDING_UNAVAILABLE", Map.of(), 0);
        }
    }

    /** Explicit offline operator review only. Retains every amount and UNCERTAIN operation; never a refund or reset. */
    synchronized void continueAfterReview(long expectedSequence,long expectedOperations,Map<Allowance,Long> expectedReserved) {
        Snapshot before=checkedSnapshot();
        if (!before.stopped() || !StopReason.UNCERTAIN_DEBIT.name().equals(before.reason()) || before.pending()!=0
                || before.sequence()!=expectedSequence || before.operationCount()!=expectedOperations
                || expectedReserved==null || expectedReserved.size()!=Allowance.values().length)
            throw new BudgetFailure("BUDGET_REVIEW_STALE",503);
        for (Allowance allowance:Allowance.values())
            if (!Objects.equals(expectedReserved.get(allowance),before.allowances().get(allowance).reserved()))
                throw new BudgetFailure("BUDGET_REVIEW_STALE",503);
        mutate(()->{
            try(var update=connection.createStatement()) {
                if(update.executeUpdate("UPDATE budget_control SET stopped=FALSE,stop_reason=NULL WHERE slot=1 AND stopped=TRUE AND stop_reason='UNCERTAIN_DEBIT'")!=1)
                    throw unavailable();
            }
        });
    }

    private void mutate(Change change) {
        checkedSnapshot();
        boolean committed = false;
        try {
            connection.setAutoCommit(false);
            change.apply();
            try (var update = connection.createStatement()) {
                if (update.executeUpdate("UPDATE budget_control SET sequence=sequence+1 WHERE slot=1 AND sequence<9223372036854775807") != 1) throw unavailable();
            }
            connection.commit(); committed = true;
            Snapshot after = snapshot();
            writeAnchor(anchorChannel, encode(expectedId, after));
        } catch (BudgetFailure failure) {
            if (committed) available = false;
            rollback(); throw failure;
        } catch (Exception failure) {
            available = false; rollback(); throw unavailable();
        } finally {
            try { connection.setAutoCommit(true); }
            catch (SQLException failure) { available = false; }
        }
        if (!available) throw unavailable();
    }

    private Snapshot checkedSnapshot() {
        if (!available || closed) throw unavailable();
        try {
            requireWritable(databaseFile); requireWritable(anchor);
            if (!Objects.equals(databaseKey, fileKey(databaseFile)) || !Objects.equals(anchorKey, fileKey(anchor))) throw unavailable();
            Snapshot snapshot = snapshot();
            if (!readAnchor().equals(encode(expectedId, snapshot))) throw unavailable();
            return snapshot;
        } catch (Exception failure) { throw failed(); }
    }

    private Snapshot snapshot() throws SQLException {
        long sequence; boolean stopped; String reason;
        try (var statement = connection.createStatement(); var rows = statement.executeQuery("SELECT ledger_id,schema_version,sequence,stopped,stop_reason FROM budget_control")) {
            if (!rows.next() || !expectedId.equals(rows.getObject(1, UUID.class)) || rows.getInt(2) != 1) throw unavailable();
            sequence = rows.getLong(3); stopped = rows.getBoolean(4); reason = rows.getString(5);
            if (sequence < 0 || rows.next() || (stopped && reason == null) || (!stopped && reason != null)) throw unavailable();
            if (reason != null) StopReason.valueOf(reason);
        }
        var allowances = new EnumMap<Allowance, AllowanceStatus>(Allowance.class);
        try (var statement = connection.createStatement(); var rows = statement.executeQuery("SELECT name,ceiling,reserved FROM allowances")) {
            while (rows.next()) {
                Allowance allowance = Allowance.valueOf(rows.getString(1));
                long ceiling = rows.getLong(2), reserved = rows.getLong(3);
                if (ceiling != allowance.ceiling() || reserved < 0 || reserved > ceiling || allowances.put(allowance, new AllowanceStatus(ceiling, reserved)) != null) throw unavailable();
            }
        }
        if (allowances.size() != Allowance.values().length) throw unavailable();
        long count = 0, pending = 0;
        var totals = new EnumMap<Allowance, Long>(Allowance.class);
        try (var statement = connection.createStatement(); var rows = statement.executeQuery("SELECT allowance,COUNT(*),SUM(amount),SUM(CASE WHEN state='RESERVED' THEN 1 ELSE 0 END) FROM operations GROUP BY allowance")) {
            while (rows.next()) {
                Allowance allowance = Allowance.valueOf(rows.getString(1));
                count = Math.addExact(count, rows.getLong(2)); pending = Math.addExact(pending, rows.getLong(4));
                totals.put(allowance, rows.getLong(3));
            }
        }
        for (Allowance allowance : Allowance.values()) {
            if (totals.getOrDefault(allowance, 0L) != allowances.get(allowance).reserved()) throw unavailable();
        }
        return new Snapshot(sequence, stopped, reason, Map.copyOf(allowances), count, pending);
    }

    private String readAnchor() throws IOException {
        long size = anchorChannel.size();
        if (size <= 0 || size > 512) throw unavailable();
        ByteBuffer bytes = ByteBuffer.allocate((int) size);
        long position = 0;
        while (bytes.hasRemaining()) {
            int read = anchorChannel.read(bytes, position);
            if (read <= 0) throw unavailable();
            position += read;
        }
        return new String(bytes.array(), StandardCharsets.US_ASCII);
    }

    private void setStopped(StopReason reason) throws SQLException {
        try (PreparedStatement update = connection.prepareStatement("UPDATE budget_control SET stopped=TRUE,stop_reason=? WHERE slot=1")) {
            update.setString(1, reason.name()); if (update.executeUpdate() != 1) throw unavailable();
        }
    }
    private void rollback() { try { connection.rollback(); } catch (SQLException failure) { available = false; } }
    private BudgetFailure failed() { available = false; return unavailable(); }
    static BudgetFailure unavailable() { return new BudgetFailure("SPENDING_UNAVAILABLE", 503); }
    static Path databaseFile(Path base) { return Path.of(base + ".mv.db"); }
    static Path validBase(Path path) throws IOException {
        Path base = Objects.requireNonNull(path).toAbsolutePath().normalize();
        if (base.toString().contains(";") || base.getFileName().toString().endsWith(".mv.db") || !Files.isDirectory(base.getParent())) throw unavailable();
        return base;
    }
    static Path validAnchor(Path base, Path path) throws IOException {
        Path anchor = Objects.requireNonNull(path).toAbsolutePath().normalize();
        if (!Files.isDirectory(anchor.getParent()) || anchor.startsWith(base.getParent())) throw unavailable();
        return anchor;
    }
    static String url(Path base, boolean existing) {
        return "jdbc:h2:file:" + base + ";IFEXISTS=" + existing + ";AUTO_SERVER=FALSE;DB_CLOSE_ON_EXIT=FALSE;WRITE_DELAY=0;LOCK_TIMEOUT=1000";
    }
    private static Object fileKey(Path path) throws IOException {
        Object key = Files.readAttributes(path, BasicFileAttributes.class, LinkOption.NOFOLLOW_LINKS).fileKey();
        if (key == null) throw unavailable();
        return key;
    }
    private static void requireWritable(Path path) {
        if (!Files.isRegularFile(path, LinkOption.NOFOLLOW_LINKS) || !Files.isWritable(path) || !Files.isWritable(path.getParent())) throw unavailable();
    }
    static String initialAnchor(UUID id) {
        var allowances = new EnumMap<Allowance, AllowanceStatus>(Allowance.class);
        for (Allowance allowance : Allowance.values()) allowances.put(allowance, new AllowanceStatus(allowance.ceiling(), 0));
        return encode(id, new Snapshot(0, false, null, allowances, 0, 0));
    }
    private static String encode(UUID id, Snapshot state) {
        return "days-retold-budget-v1\n" + id + "\n" + state.sequence() + "\n"
            + state.allowances().get(Allowance.INTEGRATION).reserved() + "\n"
            + state.allowances().get(Allowance.BETA).reserved() + "\n"
            + state.allowances().get(Allowance.DEMONSTRATION).reserved() + "\n"
            + state.operationCount() + "\n" + state.stopped() + "\n" + (state.reason() == null ? "NONE" : state.reason()) + "\n";
    }
    static void writeAnchor(FileChannel channel, String value) throws IOException {
        ByteBuffer bytes = StandardCharsets.US_ASCII.encode(value);
        channel.truncate(0); channel.position(0);
        while (bytes.hasRemaining()) channel.write(bytes);
        channel.force(true);
    }
    private static void quietlyClose(AutoCloseable resource) {
        if (resource != null) try { resource.close(); } catch (Exception ignored) { /* Safe failure contains no raw storage details. */ }
    }
    @Override public synchronized void close() {
        if (closed) return;
        closed = true; available = false;
        quietlyClose(connection); quietlyClose(anchorLock); quietlyClose(anchorChannel);
    }
}

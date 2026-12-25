package com.twisteddiary.budget;

import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.sql.DriverManager;
import java.util.UUID;

/** Deliberately separate entry point. Application startup must never call this class. */
public final class BudgetProvisioner {
    private BudgetProvisioner() {}
    public static UUID provision(Path databaseBase, Path externalAnchor) {
        try {
            Path base = SpendingLedger.validBase(databaseBase);
            Path anchor = SpendingLedger.validAnchor(base, externalAnchor);
            if (Files.exists(SpendingLedger.databaseFile(base)) || Files.exists(anchor)) throw SpendingLedger.unavailable();
            UUID id = UUID.randomUUID();
            // CREATE_NEW prevents reprovisioning. A partial failure stays closed for manual review.
            try (FileChannel channel = FileChannel.open(anchor, StandardOpenOption.CREATE_NEW, StandardOpenOption.READ, StandardOpenOption.WRITE);
                 var lock = channel.lock();
                 var connection = DriverManager.getConnection(SpendingLedger.url(base, false), "sa", "")) {
                connection.setAutoCommit(false);
                try (var statement = connection.createStatement()) {
                    statement.execute("CREATE TABLE budget_control(slot INT PRIMARY KEY CHECK(slot=1),ledger_id UUID NOT NULL,schema_version INT NOT NULL CHECK(schema_version=1),sequence BIGINT NOT NULL CHECK(sequence>=0),stopped BOOLEAN NOT NULL,stop_reason VARCHAR(32))");
                    statement.execute("CREATE TABLE allowances(name VARCHAR(24) PRIMARY KEY CHECK(name IN ('INTEGRATION','BETA','DEMONSTRATION')),ceiling BIGINT NOT NULL CHECK(ceiling>0),reserved BIGINT NOT NULL CHECK(reserved>=0 AND reserved<=ceiling))");
                    statement.execute("CREATE TABLE operations(operation_id UUID PRIMARY KEY,allowance VARCHAR(24) NOT NULL REFERENCES allowances(name),service VARCHAR(24) NOT NULL CHECK(service IN ('STORY','TRANSCRIPTION','TRANSLATION','NARRATION')),amount BIGINT NOT NULL CHECK(amount>0),created_at TIMESTAMP WITH TIME ZONE NOT NULL,state VARCHAR(16) NOT NULL CHECK(state IN ('RESERVED','COMPLETED','UNCERTAIN')))");
                }
                try (var insert = connection.prepareStatement("INSERT INTO budget_control VALUES(1,?,1,0,FALSE,NULL)")) {
                    insert.setObject(1, id); insert.executeUpdate();
                }
                try (var insert = connection.prepareStatement("INSERT INTO allowances VALUES(?,?,0)")) {
                    for (Allowance allowance : Allowance.values()) {
                        insert.setString(1, allowance.name()); insert.setLong(2, allowance.ceiling()); insert.executeUpdate();
                    }
                }
                connection.commit();
                SpendingLedger.writeAnchor(channel, SpendingLedger.initialAnchor(id));
            }
            return id;
        } catch (Exception failure) { throw SpendingLedger.unavailable(); }
    }
    public static void main(String[] arguments) {
        if (arguments.length != 2) throw new IllegalArgumentException("Usage: BudgetProvisioner <database-base> <independent-anchor>");
        UUID id = provision(Path.of(arguments[0]), Path.of(arguments[1]));
        System.out.println("Provisioned ledger ID: " + id);
    }
}

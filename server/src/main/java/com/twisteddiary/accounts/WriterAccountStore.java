package com.twisteddiary.accounts;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.env.Environment;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Account metadata only. This file is independent of the spending ledger and browser diaries. */
@Component
public final class WriterAccountStore {
    private static final Set<String> COMMON_PASSWORDS = Set.of("passwordpassword", "passwordpasswordpassword",
            "123456789012345", "1234567890123456", "qwertyqwertyqwerty", "letmeinletmeinletmein");
    private final Path database;
    private final PasswordEncoder passwords;
    private final boolean registration;

    public WriterAccountStore(Environment environment, @Qualifier("writerPasswords") PasswordEncoder passwords) {
        this.database = Path.of(environment.getProperty("twisted-diary.accounts.database-base", "./runtime/accounts/accounts"))
                .toAbsolutePath().normalize();
        this.passwords = passwords;
        this.registration = environment.getProperty("twisted-diary.accounts.registration-enabled", Boolean.class, true);
    }
    public boolean registrationAvailable() { return registration; }
    private static String username(String value) {
        String canonical = value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
        if (!canonical.matches("[a-z][a-z0-9._-]{2,31}")) throw new WriterAccountException(400, "INVALID_ACCOUNT");
        return canonical;
    }
    private static String displayName(String value, String fallback) {
        String display = value == null || value.isBlank() ? fallback : value.trim();
        if (display.codePointCount(0, display.length()) > 80 || display.codePoints().anyMatch(Character::isISOControl))
            throw new WriterAccountException(400, "INVALID_ACCOUNT");
        return display;
    }
    public synchronized WriterPrincipal register(String name, String display, String password, String confirmation) {
        if (!registration) throw new WriterAccountException(403, "REGISTRATION_DISABLED");
        String canonical = username(name);
        String label = displayName(display, canonical);
        if (password == null || !password.equals(confirmation) || password.codePointCount(0, password.length()) < 15
                || password.codePointCount(0, password.length()) > 128 || password.codePoints().anyMatch(Character::isISOControl)
                || COMMON_PASSWORDS.contains(password.toLowerCase(Locale.ROOT))) throw new WriterAccountException(400, "INVALID_ACCOUNT");
        String encoded = passwords.encode(password);
        WriterAccount account = new WriterAccount(UUID.randomUUID().toString(), canonical, label, "password");
        try (Connection connection = connect(); var insert = connection.prepareStatement(
                "INSERT INTO writer_accounts(id,username,password_hash,display_name,provider,created_at) VALUES(?,?,?,?,?,?)")) {
            insert.setString(1, account.id()); insert.setString(2, canonical); insert.setString(3, encoded);
            insert.setString(4, label); insert.setString(5, "password"); insert.setString(6, Instant.now().toString());
            insert.executeUpdate();
            return new WriterPrincipal(account, encoded);
        } catch (SQLException error) {
            if ("23505".equals(error.getSQLState())) throw new WriterAccountException(409, "ACCOUNT_UNAVAILABLE");
            throw unavailable();
        }
    }
    public synchronized WriterPrincipal load(String name) {
        String canonical;
        try { canonical = username(name); } catch (WriterAccountException error) { throw new UsernameNotFoundException("Account unavailable."); }
        try (Connection connection = connect(); var select = connection.prepareStatement(
                "SELECT id,username,password_hash,display_name,provider FROM writer_accounts WHERE username=?")) {
            select.setString(1, canonical);
            try (ResultSet row = select.executeQuery()) {
                if (!row.next() || row.getString("password_hash") == null) throw new UsernameNotFoundException("Account unavailable.");
                return new WriterPrincipal(account(row), row.getString("password_hash"));
            }
        } catch (SQLException error) { throw unavailable(); }
    }
    synchronized WriterAccount google(String issuer, String subject, String name) {
        if (issuer == null || issuer.isBlank() || issuer.length() > 255 || subject == null || subject.isBlank() || subject.length() > 255) throw unavailable();
        try (Connection connection = connect()) {
            try (var select = connection.prepareStatement("SELECT id,username,display_name,provider FROM writer_accounts WHERE google_issuer=? AND google_subject=?")) {
                select.setString(1, issuer); select.setString(2, subject);
                try (ResultSet row = select.executeQuery()) { if (row.next()) return account(row); }
            }
            if (!registration) throw new WriterAccountException(403, "REGISTRATION_DISABLED");
            String label = displayName(name, "Writer");
            WriterAccount account = new WriterAccount(UUID.randomUUID().toString(), null, label, "google");
            try (var insert = connection.prepareStatement("INSERT INTO writer_accounts(id,display_name,provider,google_issuer,google_subject,created_at) VALUES(?,?,?,?,?,?)")) {
                insert.setString(1, account.id()); insert.setString(2, label); insert.setString(3, "google");
                insert.setString(4, issuer); insert.setString(5, subject); insert.setString(6, Instant.now().toString()); insert.executeUpdate();
            }
            return account;
        } catch (SQLException error) { throw unavailable(); }
    }
    private static WriterAccount account(ResultSet row) throws SQLException {
        return new WriterAccount(row.getString("id"), row.getString("username"), row.getString("display_name"), row.getString("provider"));
    }
    private Connection connect() {
        try {
            Path file = Path.of(database + ".mv.db");
            if (!"accounts".equals(database.getFileName().toString()) || Files.isSymbolicLink(file)) throw unavailable();
            Files.createDirectories(database.getParent());
            if (Files.getFileStore(database.getParent()).supportsFileAttributeView("posix"))
                Files.setPosixFilePermissions(database.getParent(), PosixFilePermissions.fromString("rwx------"));
            Connection connection = DriverManager.getConnection("jdbc:h2:file:" + database + ";DB_CLOSE_ON_EXIT=FALSE;LOCK_TIMEOUT=5000;TRACE_LEVEL_FILE=0;TRACE_LEVEL_SYSTEM_OUT=0", "sa", "");
            try {
                boolean known = false; boolean hasTables = false;
                try (ResultSet tables = connection.getMetaData().getTables(null, "PUBLIC", "%", new String[]{"TABLE"})) {
                    while (tables.next()) { hasTables = true; known |= "WRITER_ACCOUNTS".equals(tables.getString("TABLE_NAME")); }
                }
                if (hasTables && !known) { connection.close(); throw unavailable(); }
                try (var statement = connection.createStatement()) {
                    statement.execute("CREATE TABLE IF NOT EXISTS writer_accounts (id VARCHAR(36) PRIMARY KEY, username VARCHAR(32) UNIQUE, "
                            + "password_hash VARCHAR(512), display_name VARCHAR(320) NOT NULL, provider VARCHAR(16) NOT NULL, "
                            + "google_issuer VARCHAR(255), google_subject VARCHAR(255), created_at VARCHAR(40) NOT NULL, UNIQUE(google_issuer,google_subject))");
                }
                if (Files.exists(file) && Files.getFileStore(file).supportsFileAttributeView("posix"))
                    Files.setPosixFilePermissions(file, PosixFilePermissions.fromString("rw-------"));
                return connection;
            } catch (Exception error) { connection.close(); throw unavailable(); }
        } catch (Exception error) { throw unavailable(); }
    }
    private static WriterAccountException unavailable() { return new WriterAccountException(503, "AUTHENTICATION_UNAVAILABLE"); }
}

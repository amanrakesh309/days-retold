package com.twisteddiary.accounts;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import java.nio.file.Path;
import java.sql.DriverManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;

class WriterAccountStoreTest {
    @TempDir Path directory;
    @Test void accountsSurviveReopeningAndStoreOnlyIndividuallySaltedPasswordHashes() throws Exception {
        var passwords = WriterSecurityConfiguration.passwords();
        var environment = new MockEnvironment().withProperty("twisted-diary.accounts.database-base", directory.resolve("accounts").toString());
        var first = new WriterAccountStore(environment, passwords);
        String password = "A fictional long passphrase " + "🌿".repeat(45) + " tail one";
        var alice = first.register("Fictional_Alice", "Fictional Alice", password, password);
        var bob = first.register("fictional_bob", "Fictional Bob", password, password);
        var reopened = new WriterAccountStore(environment, passwords);
        var saved = reopened.load("FICTIONAL_ALICE");
        assertThat(saved.account().id()).isEqualTo(alice.account().id());
        assertThat(saved.getPassword()).startsWith("{pbkdf2-sha256}").doesNotContain(password);
        assertThat(passwords.matches(password, saved.getPassword())).isTrue();
        assertThat(passwords.matches(password.replace("tail one", "tail two"), saved.getPassword())).isFalse();
        assertThat(bob.getPassword()).isNotEqualTo(saved.getPassword());
        try (var connection = DriverManager.getConnection("jdbc:h2:file:" + directory.resolve("accounts"), "sa", "");
             var columns = connection.getMetaData().getColumns(null, "PUBLIC", "WRITER_ACCOUNTS", "%")) {
            var names = new java.util.HashSet<String>(); while (columns.next()) names.add(columns.getString("COLUMN_NAME"));
            assertThat(names).containsExactlyInAnyOrder("ID", "USERNAME", "PASSWORD_HASH", "DISPLAY_NAME", "PROVIDER", "GOOGLE_ISSUER", "GOOGLE_SUBJECT", "CREATED_AT");
        }
    }
    @Test void registrationCanBeClosedWithoutDisablingExistingAccountLogin() {
        var passwords = WriterSecurityConfiguration.passwords();
        var environment = new MockEnvironment().withProperty("twisted-diary.accounts.database-base", directory.resolve("accounts").toString());
        var store = new WriterAccountStore(environment, passwords);
        var created = store.register("fictional_writer", "Fictional Writer", "Fictional account passphrase!", "Fictional account passphrase!");
        var closed = new WriterAccountStore(environment.withProperty("twisted-diary.accounts.registration-enabled", "false"), passwords);
        assertThat(closed.load("fictional_writer").account().id()).isEqualTo(created.account().id());
        assertThatThrownBy(() -> closed.register("another_writer", "Another Writer", "Fictional account passphrase!", "Fictional account passphrase!"))
                .isInstanceOf(WriterAccountException.class);
    }
}

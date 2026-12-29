package com.twisteddiary.accounts;

import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

public final class WriterPrincipal extends User {
    private final WriterAccount account;
    WriterPrincipal(WriterAccount account, String hash) {
        super(account.username() == null ? account.id() : account.username(), hash, List.of(new SimpleGrantedAuthority("ROLE_WRITER")));
        this.account = account;
    }
    public WriterAccount account() { return account; }
}

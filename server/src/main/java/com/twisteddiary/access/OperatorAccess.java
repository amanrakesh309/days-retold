package com.twisteddiary.access;

import com.twisteddiary.config.RuntimeMode;
import org.springframework.core.env.Environment;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/** Only an operator password hash is read here. Provider credentials are never read in P4. */
@Component
public final class OperatorAccess {
    private final String username;
    private final String passwordHash;
    public OperatorAccess(RuntimeMode runtime, Environment environment) {
        String name = runtime.profile().equals("sarvam") ? environment.getProperty("twisted-diary.operator.username", "") : "";
        String hash = runtime.profile().equals("sarvam") ? environment.getProperty("twisted-diary.operator.password-hash", "") : "";
        boolean valid = name.matches("[A-Za-z0-9._-]{1,64}") && hash.matches("\\{bcrypt\\}\\$2[aby]\\$1[0-6]\\$[./A-Za-z0-9]{53}");
        username = valid ? name : "";
        passwordHash = valid ? hash : "";
    }
    public boolean available() { return !username.isEmpty(); }
    String username() { return username; }
    String passwordHash() { return passwordHash; }
    public static boolean authenticated(Authentication authentication) {
        return authentication != null && authentication.isAuthenticated()
                && authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_OPERATOR"));
    }
}

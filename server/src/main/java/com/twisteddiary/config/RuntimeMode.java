package com.twisteddiary.config;

import java.util.Set;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
public final class RuntimeMode {
    private static final Set<String> ALLOWED = Set.of("mock", "local", "sarvam");
    private final String profile;

    public RuntimeMode(Environment environment) {
        String[] profiles = environment.getActiveProfiles();
        if (profiles.length == 0) profiles = environment.getDefaultProfiles();
        if (profiles.length != 1 || !ALLOWED.contains(profiles[0])) {
            throw new IllegalStateException("Select exactly one supported profile: mock, local or sarvam.");
        }
        profile = profiles[0];
    }

    public String profile() { return profile; }
    public String effectiveMode() { return profile.equals("sarvam") ? "restricted" : profile; }
    public boolean paidAvailable() { return false; }
}

package com.twisteddiary.api;

import java.util.List;

public record Capabilities(
        int schemaVersion, String serverProfile, String mode, List<String> allowedOperations,
        List<String> languages, String csrfToken, Story story, Narration narration, Access access) {
    public record Access(boolean operatorLoginAvailable, boolean authenticated) {}
    public record Story(String provider, String model, boolean available) {}
    public record Voice(String id, String label, String language) {}
    public record Defaults(String fantasy, String comedy) {}
    public record Narration(int capabilitiesVersion, String model, boolean paidAvailable,
            boolean cachedReplayAvailable, boolean directionEnabled, int rulesVersion,
            String codec, int maxPartCharacters, int maxParts, List<Voice> voices, Defaults defaults,
            String provider, boolean fixtureAvailable) {}
}

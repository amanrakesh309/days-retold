package com.twisteddiary.config;

import org.springframework.stereotype.Component;

/** P0 has no paid adapter, access gate or ledger. Configuration alone cannot enable narration. */
@Component
public final class BulbulFoundation {
    public String model() { return "bulbul:v4-pro"; }
    public boolean enabled() { return false; }
    public int capabilitiesVersion() { return 1; }
    public int rulesVersion() { return 1; }
    public int maxPartCharacters() { return 500; }
    public int maxParts() { return 8; }
}

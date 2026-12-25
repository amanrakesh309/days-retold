package com.twisteddiary.config;

import com.twisteddiary.story.StoryFailure;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Transient action metadata only. This is neither diary storage nor the future spending ledger. */
@Component
public final class OperationRegistry {
    private final LinkedHashMap<UUID, Instant> operations = new LinkedHashMap<>();
    public synchronized void claim(UUID operation) {
        Instant now = Instant.now();
        operations.values().removeIf(time -> time.isBefore(now.minusSeconds(3600)));
        if (operations.containsKey(operation)) throw new StoryFailure(409, "DUPLICATE_OPERATION", false);
        if (operations.size() >= 4096) throw new StoryFailure(503, "OPERATIONS_UNAVAILABLE", true);
        operations.put(operation, now);
    }
}

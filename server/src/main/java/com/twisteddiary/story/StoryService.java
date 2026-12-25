package com.twisteddiary.story;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public final class StoryService {
    private final StoryGenerator generator;
    private final StoryPayloadValidator validator;
    // Transient metadata only. This is not the later durable live spending ledger or a result cache.
    private final LinkedHashMap<UUID, Instant> operations = new LinkedHashMap<>();
    public StoryService(StoryGenerator generator, StoryPayloadValidator validator) {
        this.generator = generator;
        this.validator = validator;
    }
    public StoryContracts.Response generate(UUID operation, StoryContracts.Request request) {
        claim(operation);
        return validator.response(generator.generate(request), request.style());
    }
    private synchronized void claim(UUID operation) {
        Instant now = Instant.now();
        operations.values().removeIf(time -> time.isBefore(now.minusSeconds(3600)));
        if (operations.containsKey(operation)) throw new StoryFailure(409, "DUPLICATE_OPERATION", false);
        if (operations.size() >= 4096) throw new StoryFailure(503, "OPERATIONS_UNAVAILABLE", true);
        operations.put(operation, now);
    }
}

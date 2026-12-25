package com.twisteddiary.story;

import com.twisteddiary.config.OperationRegistry;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public final class StoryService {
    private final StoryGenerator generator;
    private final StoryPayloadValidator validator;
    private final OperationRegistry operations;
    public StoryService(StoryGenerator generator, StoryPayloadValidator validator, OperationRegistry operations) {
        this.generator = generator;
        this.validator = validator;
        this.operations = operations;
    }
    public StoryContracts.Response generate(UUID operation, StoryContracts.Request request) {
        operations.claim(operation);
        return validator.response(generator.generate(request), request.style());
    }
}

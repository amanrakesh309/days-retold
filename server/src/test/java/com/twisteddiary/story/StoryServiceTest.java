package com.twisteddiary.story;

import static org.assertj.core.api.Assertions.*;
import com.twisteddiary.config.OperationRegistry;
import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class StoryServiceTest {
    @Test void applicationBoundaryChecksExplicitRequirementEvenForAnInternalGeneratorAndNeverRetries() {
        var calls = new AtomicInteger();
        StoryGenerator generator = request -> {
            calls.incrementAndGet();
            return new Response("A fictional title", "The Blue Door waited.", List.of(),
                    new Proposal(null, null, null, "The Blue Door waited.", null));
        };
        var service = new StoryService(generator, new StoryPayloadValidator(), new OperationRegistry());
        var request = new Request("A fictional Blue Door.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, null, null, null, null, new RequiredDetail(FactKind.PLACE, "Blue Door")));
        UUID operation = UUID.randomUUID();
        assertThatThrownBy(() -> service.generate(operation, request)).isInstanceOfSatisfying(StoryFailure.class, failure -> {
            assertThat(failure.code()).isEqualTo("STORY_REQUIREMENT_UNMET"); assertThat(failure.retryable()).isFalse();
        });
        assertThatThrownBy(() -> service.generate(operation, request)).isInstanceOfSatisfying(StoryFailure.class,
                failure -> assertThat(failure.code()).isEqualTo("DUPLICATE_OPERATION"));
        assertThat(calls).hasValue(1);
    }
}

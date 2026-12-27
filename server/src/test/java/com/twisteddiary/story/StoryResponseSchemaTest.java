package com.twisteddiary.story;

import static org.assertj.core.api.Assertions.assertThat;
import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class StoryResponseSchemaTest {
    private Request fantasy(RequiredDetail required) {
        return new Request("A fictional Blue Door.", Style.FANTASY, Language.EN_IN,
                new Context("A fictional city.", null, List.of(), null, null, null, required));
    }
    @Test void schemaSpecializesProposalByStyleAndKeepsLegacyDetailAndIdentityNullable() {
        JsonNode fantasy = StoryResponseSchema.forRequest(fantasy(null));
        assertThat(fantasy.at("/properties/proposal/type").asString()).isEqualTo("object");
        assertThat(fantasy.at("/properties/proposal").has("oneOf")).isFalse();
        assertThat(fantasy.at("/properties/proposal/properties/detail/oneOf/0/type").asString()).isEqualTo("null");
        assertThat(fantasy.at("/properties/proposal/properties/bookTitle/type/1").asString()).isEqualTo("null");
        assertThat(fantasy.at("/properties/proposal/properties/alias/type/1").asString()).isEqualTo("null");
        JsonNode comedy = StoryResponseSchema.forRequest(new Request("A fictional pause.", Style.COMEDY, Language.EN_IN, null));
        assertThat(comedy.at("/properties/proposal/type").asString()).isEqualTo("null");
        assertThat(comedy.at("/properties/proposal").size()).isEqualTo(1);
    }
    @Test void requirementMakesDetailNonNullWithExactKindNameEnumsAndBoundedFact() {
        JsonNode schema = StoryResponseSchema.forRequest(fantasy(new RequiredDetail(FactKind.PLACE, "Blue Door")));
        JsonNode detail = schema.at("/properties/proposal/properties/detail");
        assertThat(detail.path("type").asString()).isEqualTo("object");
        assertThat(detail.has("oneOf")).isFalse();
        assertThat(detail.path("additionalProperties").asBoolean()).isFalse();
        assertThat(detail.path("required").toString()).isEqualTo("[\"kind\",\"name\",\"fact\"]");
        assertThat(detail.at("/properties/kind/enum").toString()).isEqualTo("[\"place\"]");
        assertThat(detail.at("/properties/name/enum").toString()).isEqualTo("[\"Blue Door\"]");
        assertThat(detail.at("/properties/fact/minLength").asInt()).isEqualTo(1);
        assertThat(detail.at("/properties/fact/maxLength").asInt()).isEqualTo(160);
        assertThat(StoryResponseSchema.forRequest(fantasy(null)).at("/properties/proposal/properties/detail/oneOf").isArray()).isTrue();
    }
}

package com.twisteddiary.story;

import com.twisteddiary.story.StoryContracts.*;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Specializes the shared schema for the writer's explicit reviewed request. */
public final class StoryResponseSchema {
    private static final JsonMapper MAPPER = JsonMapper.builder().build();
    private static final JsonNode SHARED = load();
    private StoryResponseSchema() {}

    public static JsonNode forRequest(Request request) {
        ObjectNode schema = (ObjectNode) SHARED.deepCopy();
        ObjectNode properties = (ObjectNode) schema.get("properties");
        if (request.style() == Style.COMEDY) {
            properties.set("proposal", MAPPER.valueToTree(Map.of("type", "null")));
        } else {
            ObjectNode proposal = (ObjectNode) properties.path("proposal").path("oneOf").get(1).deepCopy();
            if (request.context() != null && request.context().recentChapters() != null) {
                ((tools.jackson.databind.node.ArrayNode) proposal.get("required")).add("resolvesPreviousThread");
            }
            RequiredDetail required = request.context() == null ? null : request.context().requiredDetail();
            if (required != null) {
                ((ObjectNode) proposal.get("properties")).set("detail", MAPPER.valueToTree(Map.of(
                        "type", "object", "additionalProperties", false, "required", List.of("kind", "name", "fact"),
                        "properties", Map.of(
                            "kind", Map.of("enum", List.of(required.kind().name().toLowerCase(Locale.ROOT))),
                            "name", Map.of("type", "string", "enum", List.of(required.name()), "minLength", 1, "maxLength", 80),
                            "fact", Map.of("type", "string", "minLength", 1, "maxLength", 160)))));
            }
            properties.set("proposal", proposal);
        }
        if (request.language() == Language.HI_IN) {
            String pattern = hindiTitlePattern(request.context());
            ((ObjectNode) properties.get("title")).put("pattern", pattern)
                .put("description", "A fluent Hindi scene title in Devanagari. Preserve an exact reviewed proper name; do not use a generic English heading.");
            if (request.style() == Style.FANTASY) ((ObjectNode) properties.at("/proposal/properties/bookTitle"))
                .put("pattern", pattern).put("description", "A Hindi book title in Devanagari, or null when no new title is proposed. Keep exact reviewed proper names.");
        }
        return schema;
    }

    private static String hindiTitlePattern(Context context) {
        Set<String> names = new LinkedHashSet<>();
        if (context != null) {
            if (context.alias() != null) names.add(context.alias());
            if (context.nameHint() != null) names.add(context.nameHint());
            if (context.requiredDetail() != null) names.add(context.requiredDetail().name());
            if (context.facts() != null) context.facts().forEach(fact -> names.add(fact.name()));
        }
        StringBuilder pattern = new StringBuilder("^(?:[\\s\\S]*[ऄ-हक़-ॡॱ-ॿ][\\s\\S]*");
        for (String name : names) {
            pattern.append("|\\s*");
            for (char letter : name.toCharArray()) {
                if ("\\.^$|?*+()[]{}".indexOf(letter) >= 0) pattern.append('\\');
                pattern.append(letter);
            }
            pattern.append("\\s*");
        }
        return pattern.append(")$").toString();
    }

    public static String requirementInstructions(Request request) {
        if (request.style() != Style.FANTASY || request.context() == null || request.context().requiredDetail() == null) return "";
        String depiction = switch (request.context().requiredDetail().kind()) {
            case PLACE -> " Depict the required place as a physical location in the fantasy world, with a spatial action or relation such as approaching, standing at, entering or moving through it. An idea or symbol merely given that name is not a place depiction. The proposed fact must describe the location or spatial action actually shown in this scene.";
            case PERSON -> " Depict the required person as a character who acts or interacts in the fantasy scene. The proposed fact must describe that character or interaction actually shown in this scene, not merely that a name was mentioned.";
            case OBJECT -> " Depict the required object as a tangible item encountered, carried or used in the fantasy scene. The proposed fact must describe the item or action actually shown in this scene, not merely that a name was mentioned.";
        };
        return " The reviewed context.requiredDetail is mandatory: put its exact name in the scene and return proposal.detail with its exact kind and name, plus a scene-grounded fact containing words or numbers. A recap mention alone does not meet this requirement."
                + depiction;
    }

    private static JsonNode load() {
        try (var stream = new ClassPathResource("contracts/story-response.schema.json").getInputStream()) {
            return MAPPER.readTree(stream);
        } catch (IOException ignored) { throw new IllegalStateException("The shared story schema is unavailable."); }
    }
}

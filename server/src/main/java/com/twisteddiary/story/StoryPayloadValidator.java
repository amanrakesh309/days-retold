package com.twisteddiary.story;

import com.twisteddiary.story.StoryContracts.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** An independent, strict application boundary. Length limits count Unicode code points. */
@Component
public final class StoryPayloadValidator {
    private final JsonMapper mapper = JsonMapper.builder().enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).build();
    public JsonNode json(byte[] bytes, boolean upstream) {
        try { return mapper.readTree(bytes); }
        catch (Exception ignored) { throw failure(upstream, true); }
    }
    public Request request(byte[] bytes) {
        JsonNode n = json(bytes, false);
        object(n, Set.of("excerpt", "style", "language", "context"), false);
        String excerpt = text(n.get("excerpt"), 2000, false, false);
        Style style = switch (text(n.get("style"), 20, false, false)) {
            case "fantasy" -> Style.FANTASY; case "comedy" -> Style.COMEDY; default -> throw failure(false, false);
        };
        Language language;
        try { language=com.twisteddiary.language.LanguageSupport.language(text(n.get("language"),20,false,false)); }
        catch(IllegalArgumentException ignored) {throw failure(false,false);}
        if (style == Style.COMEDY && n.has("context")) throw failure(false, false);
        Context context = null;
        if (style == Style.FANTASY) {
            JsonNode c = n.get("context");
            object(c, Set.of("setting", "alias", "facts", "recap", "thread", "nameHint", "requiredDetail", "recentChapters", "resolvedThreads", "lastSceneEnding"), false);
            String setting = text(c.get("setting"), 500, false, false);
            List<Fact> facts = new ArrayList<>();
            if (c.has("facts")) {
                JsonNode f = c.get("facts");
                if (!f.isArray() || f.size() > 3) throw failure(false, false);
                for (JsonNode value : f) facts.add(fact(value, false));
            }
            String nameHint = optional(c, "nameHint", 80);
            List<RecentChapter> recent = null;
            if (c.has("recentChapters")) {
                JsonNode rows = c.get("recentChapters");
                if (!rows.isArray() || rows.size() > 3) throw failure(false, false);
                recent = new ArrayList<>();
                for (JsonNode row : rows) {
                    object(row, Set.of("title", "opening"), false);
                    recent.add(new RecentChapter(text(row.get("title"), 80, false, false), text(row.get("opening"), 160, false, false)));
                }
            }
            List<String> resolved = null;
            if (c.has("resolvedThreads")) {
                JsonNode rows = c.get("resolvedThreads");
                if (!rows.isArray() || rows.size() > 3) throw failure(false, false);
                resolved = new ArrayList<>();
                for (JsonNode row : rows) resolved.add(text(row, 160, false, false));
            }
            RequiredDetail requiredDetail = c.has("requiredDetail") ? requiredDetail(c.get("requiredDetail")) : null;
            if (requiredDetail != null && ((!excerpt.contains(requiredDetail.name())
                    && facts.stream().noneMatch(f -> f.kind() == requiredDetail.kind() && f.name().equals(requiredDetail.name())))
                    || facts.stream().anyMatch(f -> f.name().equals(requiredDetail.name()) && f.kind() != requiredDetail.kind())
                    || nameHint != null && !nameHint.equals(requiredDetail.name()))) throw failure(false, false);
            context = new Context(setting, optional(c, "alias", 80), List.copyOf(facts), optional(c, "recap", 240),
                    optional(c, "thread", 160), nameHint, requiredDetail, recent, resolved, optional(c, "lastSceneEnding", 160));
        }
        return new Request(excerpt, style, language, context);
    }
    private String optional(JsonNode node, String field, int max) {
        return node.has(field) ? text(node.get(field), max, true, false) : null;
    }
    private RequiredDetail requiredDetail(JsonNode n) {
        object(n, Set.of("kind", "name"), false);
        FactKind kind = kind(n.get("kind"), false);
        return new RequiredDetail(kind, clean(text(n.get("name"), 80, false, false), false));
    }
    public Response response(byte[] bytes, Style style) {
        return response(json(bytes, true), style);
    }
    public Response response(byte[] bytes, Request request) {
        JsonNode n = json(bytes, true);
        requireDetail(n, request);
        Response result = response(n, request.style());
        StoryQuality.require(result, request);
        return result;
    }
    private Response response(JsonNode n, Style style) {
        object(n, Set.of("title", "scene", "proposal", "cues"), true);
        String title = clean(text(n.get("title"), 80, false, true));
        String scene = clean(text(n.get("scene"), 800, false, true));
        if (!n.has("proposal")) throw failure(true, false);
        JsonNode p = n.get("proposal");
        Proposal proposal = null;
        if (style == Style.COMEDY) {
            if (!p.isNull()) throw failure(true, false);
        } else {
            object(p, Set.of("bookTitle", "alias", "detail", "recap", "thread", "resolvesPreviousThread"), true);
            for (String field : List.of("bookTitle", "alias", "detail", "recap", "thread")) if (!p.has(field)) throw failure(true, false);
            if (p.has("resolvesPreviousThread") && !p.get("resolvesPreviousThread").isBoolean()) throw failure(true, false);
            proposal = new Proposal(nullable(p.get("bookTitle"), 80, false), nullable(p.get("alias"), 80, false),
                    p.get("detail").isNull() ? null : fact(p.get("detail"), true),
                    clean(text(p.get("recap"), 240, true, true)), nullable(p.get("thread"), 160, true), p.path("resolvesPreviousThread").asBoolean(false));
        }
        return new Response(title, scene, cues(n.get("cues"), scene), proposal);
    }
    public Response response(Response response, Style style) {
        return response(mapper.writeValueAsBytes(response), style);
    }
    public Response response(Response response, Request request) {
        return response(mapper.writeValueAsBytes(response), request);
    }
    private static void requireDetail(JsonNode n, Request request) {
        RequiredDetail required = request.context() == null ? null : request.context().requiredDetail();
        if (request.style() != Style.FANTASY || required == null) return;
        JsonNode detail = n.path("proposal").path("detail");
        JsonNode fact = detail.path("fact");
        if (!detail.isObject() || !detail.path("kind").isString()
                || !detail.path("kind").stringValue().equals(required.kind().name().toLowerCase(java.util.Locale.ROOT))
                || !detail.path("name").isString() || !detail.path("name").stringValue().equals(required.name())
                || !n.path("scene").isString() || !n.path("scene").stringValue().contains(required.name())
                || !fact.isString() || fact.stringValue().codePoints().noneMatch(StoryPayloadValidator::letterOrNumber)) {
            org.slf4j.LoggerFactory.getLogger(StoryPayloadValidator.class).warn(
                "Story requirement rejected: detailObject={}, kindMatches={}, nameMatches={}, sceneContainsName={}, factHasLettersOrNumbers={}",
                detail.isObject(), detail.path("kind").asString("").equals(required.kind().name().toLowerCase(java.util.Locale.ROOT)),
                detail.path("name").asString("").equals(required.name()), n.path("scene").asString("").contains(required.name()),
                fact.isString() && fact.stringValue().codePoints().anyMatch(StoryPayloadValidator::letterOrNumber));
            throw new StoryFailure(502, "STORY_REQUIREMENT_UNMET", false);
        }
    }
    private static boolean letterOrNumber(int point) {
        int type = Character.getType(point);
        return Character.isLetter(point) || type == Character.DECIMAL_DIGIT_NUMBER
                || type == Character.LETTER_NUMBER || type == Character.OTHER_NUMBER;
    }
    private Fact fact(JsonNode n, boolean upstream) {
        object(n, Set.of("kind", "name", "fact"), upstream);
        FactKind kind = kind(n.get("kind"), upstream);
        String name = text(n.get("name"), 80, false, upstream);
        String fact = text(n.get("fact"), 160, false, upstream);
        return new Fact(kind, upstream ? clean(name) : name, upstream ? clean(fact) : fact);
    }
    private FactKind kind(JsonNode n, boolean upstream) {
        return switch (text(n, 10, false, upstream)) {
            case "person" -> FactKind.PERSON; case "place" -> FactKind.PLACE; case "object" -> FactKind.OBJECT;
            default -> throw failure(upstream, false);
        };
    }
    private String nullable(JsonNode n, int max, boolean empty) {
        if (n == null) throw failure(true, false);
        return n.isNull() ? null : clean(text(n, max, empty, true));
    }
    private List<Cue> cues(JsonNode n, String scene) {
        if (n == null) return List.of();
        try {
            if (!n.isArray() || n.size() > 8) return List.of();
            List<Cue> cues = new ArrayList<>();
            for (JsonNode c : n) {
                object(c, Set.of("sentence", "emotion", "soundAfter"), true);
                if (c.size() != 3 || !c.get("sentence").isIntegralNumber() || !c.get("sentence").canConvertToInt()) return List.of();
                int index = c.get("sentence").intValue();
                String rawEmotion = c.get("emotion").isNull() ? null : text(c.get("emotion"), 20, false, true);
                if (rawEmotion != null && !Set.of("happy", "sad", "angry", "fear", "confused", "lust", "whisper", "shout").contains(rawEmotion)) return List.of();
                Emotion emotion = rawEmotion == null ? null : Emotion.valueOf(rawEmotion.toUpperCase(java.util.Locale.ROOT));
                Sound sound = c.get("soundAfter").isNull() ? null : Sound.valueOf(text(c.get("soundAfter"), 20, false, true));
                cues.add(new Cue(index, emotion, sound));
            }
            // The same deterministic sentence rule is shared with the pure narration planner.
            var directed = cues.stream().map(c -> new com.twisteddiary.speech.NarrationPlanner.Cue(c.sentence(),
                    c.emotion() == null ? null : c.emotion().name().toLowerCase(java.util.Locale.ROOT),
                    c.soundAfter() == null ? null : c.soundAfter().name())).toList();
            return com.twisteddiary.speech.NarrationPlanner.validateCues(scene, directed).size() == cues.size() ? List.copyOf(cues) : List.of();
        } catch (RuntimeException ignored) { return List.of(); }
    }
    private static void object(JsonNode n, Set<String> keys, boolean upstream) {
        if (n == null || !n.isObject()) throw failure(upstream, false);
        for (String name : n.propertyNames()) if (!keys.contains(name)) throw failure(upstream, false);
    }
    private static String text(JsonNode n, int max, boolean empty, boolean upstream) {
        if (n == null || !n.isString()) throw failure(upstream, false);
        String value = n.stringValue();
        if ((!empty && value.isBlank()) || value.codePointCount(0, value.length()) > max) throw failure(upstream, false);
        // Reject malformed UTF-16 instead of silently replacing it at a later encoding boundary.
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (Character.isHighSurrogate(c)) {
                if (++i >= value.length() || !Character.isLowSurrogate(value.charAt(i))) throw failure(upstream, false);
            } else if (Character.isLowSurrogate(c)) throw failure(upstream, false);
        }
        return value;
    }
    private static String clean(String text) {
        return clean(text, true);
    }
    private static String clean(String text, boolean upstream) {
        boolean unsafeControl = text.chars().anyMatch(c -> (c < 0x20 && c != 9 && c != 10 && c != 13) || c == 0x7f);
        if (unsafeControl) throw failure(upstream, false);
        if (text.indexOf('<') >= 0 || text.indexOf('>') >= 0 || text.matches("(?is).*\\[(?:LAUGH|CRY|SIGH|COUGH|happy|sad|angry|fear|confused|lust|whisper|shout)\\].*")) throw failure(upstream, false);
        return text;
    }
    private static StoryFailure failure(boolean upstream, boolean syntax) {
        return new StoryFailure(upstream ? 502 : syntax ? 400 : 422,
                upstream ? "INVALID_PROVIDER_RESPONSE" : syntax ? "INVALID_REQUEST" : "INVALID_STORY_REQUEST", false);
    }
}

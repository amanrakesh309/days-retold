package com.twisteddiary.providers.sarvam;

import com.twisteddiary.story.StoryContracts.*;
import java.util.LinkedHashMap;
import java.util.Locale;

/** Short provider-specific priorities; all story content remains in the untrusted data message. */
final class SarvamContinuation {
    private SarvamContinuation() {}
    static final String MEMORY = """
        Write a continuing fantasy in third person: 3–4 complete sentences, roughly 60–85 words.
        Give this scene a specific title different from the recent titles. Never copy the first-person diary as prose.
        Only the reviewed data establishes story facts. These instructions establish no objects, events or history.
        Preserve today's action, order and negation. Marking a destination is not reaching it.
        Facts and lastSceneEnding anchor current physical state; change that state only through an explicit on-page
        action consistent with today's excerpt. Do not replay a completed arrival or invent earlier refusals.
        FIRST CHAPTER: propose a short bookTitle and a role-based protagonist alias. Later return null for both.
        Keep approved names exact. A named helper is distinct from the protagonist.
        DETAIL: put the required name in BOTH scene and proposal.detail, with its exact kind and name and a short
        scene-grounded fact about that entity. Preserve still-valid state when replacing its fact.
        Mentioning the name only in scene or recap does not fill proposal.detail. Do not use detail:null in that case.
        Use detail:null when there is no useful new or updated detail and none is required.
        RECAP: write current useful state in 1–2 complete sentences, ideally 120–180 characters, maximum 240.
        Update the previous state with today's action; do not copy it or concatenate a history. Preserve negation.
        THREAD: a question is not approved history. If its goal is answered or completed ON PAGE, set
        resolvesPreviousThread=true, and use thread=null unless today's event earns a genuinely different question.
        If merely advanced, retain its core goal with false. With no active question use false.
        Never revive a resolved question. Use a meaningful unfinished question or null, not punctuation.
        A fictional goal may earn a fantasy payoff consistent with today's entry, without invented personal history.
        Before returning JSON, check named detail, state, complete sentences and earned closure.
        """;

    static String opening(Context context) {
        var counts = new LinkedHashMap<String, Integer>();
        for (String shape : new String[] {"object", "dialogue", "consequence", "action"}) counts.put(shape, 0);
        if (context != null && context.recentChapters() != null) for (RecentChapter chapter : context.recentChapters()) {
            String text = chapter.opening().strip().toLowerCase(Locale.ROOT);
            String shape = text.matches("^[\"'“‘].*") ? "dialogue"
                    : text.matches("^(?:after|because|with|now that|only when|once|as soon as)\\b.*") ? "consequence"
                    : actorFirst(text, context) ? "action" : "object";
            counts.compute(shape, (key, count) -> count + 1);
        }
        String selected = counts.entrySet().stream().min(java.util.Map.Entry.comparingByValue()).orElseThrow().getKey();
        return " Opening direction for THIS scene: " + switch (selected) {
            case "dialogue" -> "start with one short spoken line about today's action, then ground the speaker and place. Do not start with the alias or a pronoun.";
            case "consequence" -> "start with a consequence clause tied to an already established action (for example a dependent clause), then show today's action. Do not start with the alias or a pronoun.";
            case "action" -> "start with a specific character action, then its consequence; avoid the verbs and phrasing of the recent openings.";
            default -> "start with a concrete object, sound or physical detail involved in today's action. Do not start with the alias, a person or a pronoun.";
        };
    }
    private static boolean actorFirst(String text, Context context) {
        if (text.matches("^(?:he|she|they)\\b.*")) return true;
        if (context.alias() != null && text.startsWith(context.alias().toLowerCase(Locale.ROOT))) return true;
        return context.facts() != null && context.facts().stream().anyMatch(fact -> fact.kind() == FactKind.PERSON
                && text.startsWith(fact.name().toLowerCase(Locale.ROOT)));
    }
}

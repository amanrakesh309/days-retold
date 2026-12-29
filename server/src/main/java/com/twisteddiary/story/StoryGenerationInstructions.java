package com.twisteddiary.story;

/** Shared factual and cue-field rules for both story providers and both styles. */
public final class StoryGenerationInstructions {
    private StoryGenerationInstructions() {}
    public static final String LANGUAGE = " The selected language applies to title, scene and all newly proposed memory text, including proposal.bookTitle. "
        + "Write idiomatically in the selected language and its native script; use its own sentence rhythm rather than a literal English rewrite. "
        + "For hi-IN write fluent, idiomatic Hindi in Devanagari, including a Hindi title; do not leave a generic English heading. "
        + "Preserve reviewed person, place and object names exactly as supplied, including Latin-script names such as Blue Door. "
        + "Use natural sentence structure and pronouns in the selected language rather than word-for-word English phrasing. ";
    public static final String MEANING = " Preserve the reviewed meaning, choices and negation. "
        + "Keep the time of each reviewed action. A completed past non-event must remain a past fact in both scene and fantasy recap, never a thought, intention, promise or future refusal. "
        + "Retain that central negative fact in the recap even when fictional staging is added. "
        + "Never invent real-life events, unseen past or missing-day activity. Do not add unreviewed dates, durations, quantities or personal backstory. "
        + "Approved fantasy continuity and clearly fictional staging do not establish extra real-life events. ";
    public static final String COMEDY = " Write a small observational comic scene, not a factual summary with a joke appended. "
        + "Find the specific contradiction between the writer's plan and the reviewed outcome. Let that contrast build through concrete details already in the excerpt, then end on a crisp, understated comic turn. "
        + "Use dry wit, precise word choice and comic timing; vary sentence length and let the final sentence do work. Do not explain why it is funny or announce a moral. "
        + "Avoid stock jokes about coffee, the universe, adulting, productivity or a crowd unless that exact material is in the excerpt. Do not pad a sparse entry with invented facts. "
        + "Retell only the reviewed moment. Keep humour in understatement and wording, not invented facts. "
        + "Do not add named people, places, audiences, dialogue, errands or a history that the excerpt did not supply. "
        + "Style example only, never source facts: excerpt 'I changed the document title twice and closed it without writing a line.' "
        + "A fitting turn is 'The title had enjoyed two revisions. The document itself remained admirably untouched.' "
        + "Build a different observation from the actual reviewed excerpt; never copy the example into an unrelated story. ";
    public static final String CUES = " Voice metadata belongs only in the optional cues array; prefer an empty array when no cue is needed. "
        + "Each cue has a zero-based sentence index, emotion and soundAfter. Use at most eight unique ascending indices. "
        + "emotion is null or happy, sad, fear, confused, whisper or shout; soundAfter is null or LAUGH or SIGH. These are JSON field values, never story words. "
        + "Never place voice directions, bracketed tags or standalone uppercase sound controls in title, scene or proposal. Ordinary lowercase words remain prose. ";
}

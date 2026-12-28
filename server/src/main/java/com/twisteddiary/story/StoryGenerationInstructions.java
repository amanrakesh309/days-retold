package com.twisteddiary.story;

/** Shared factual and cue-field rules for both story providers and both styles. */
public final class StoryGenerationInstructions {
    private StoryGenerationInstructions() {}
    public static final String LANGUAGE = " The selected language applies to title, scene and all newly proposed memory text, including proposal.bookTitle. "
        + "For hi-IN write fluent, idiomatic Hindi in Devanagari, including a Hindi title; do not leave a generic English heading. "
        + "Preserve reviewed person, place and object names exactly as supplied, including Latin-script names such as Blue Door. "
        + "Use natural Hindi sentence structure and pronouns rather than word-for-word English phrasing. ";
    public static final String MEANING = " Preserve the reviewed meaning, choices and negation. "
        + "Never invent real-life events, unseen past or missing-day activity. Do not add unreviewed dates, durations, quantities or personal backstory. "
        + "Approved fantasy continuity and clearly fictional staging do not establish extra real-life events. ";
    public static final String COMEDY = " Retell only the reviewed moment. Keep humour in understatement and wording, not invented facts. "
        + "Do not add named people, places, audiences, dialogue, errands or a history that the excerpt did not supply. ";
    public static final String CUES = " Voice metadata belongs only in the optional cues array; prefer an empty array when no cue is needed. "
        + "Each cue has a zero-based sentence index, emotion and soundAfter. Use at most eight unique ascending indices. "
        + "emotion is null or happy, sad, fear, confused, whisper or shout; soundAfter is null or LAUGH or SIGH. These are JSON field values, never story words. "
        + "Never place voice directions, bracketed tags or standalone uppercase sound controls in title, scene or proposal. Ordinary lowercase words remain prose. ";
}

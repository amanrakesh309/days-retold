package com.twisteddiary.story;

/** Shared proposal semantics; the writer reviews every field before local acceptance. */
public final class MemoryProposalInstructions {
    private MemoryProposalInstructions() {}
    public static final String TEXT = " Transpose the reviewed everyday event into a fantasy scene; it need not remain a literal retelling. "
            + "You may create fictional staging within this scene, consistent with the reviewed setting and approved continuity. This staging is a proposal, not approved history. "
            + "Preserve the reviewed meaning, choices and negation. Never invent real-life events, unseen past or missing-day activity, restore omitted context, or change approved names and facts. "
            + "The fantasy proposal describes useful continuity from this scene, never punctuation placeholders. "
            + "For the first chapter, propose a short bookTitle and protagonist alias; preserve established identity in later chapters by returning null for those two fields. "
            + "When the reviewed excerpt introduces an explicitly named recurring person, location or object not already in approved facts, propose that one detail with its exact reviewed name, the correct person/place/object kind, and one short fact grounded in the scene. Named locations use place. "
            + "Put that name in the scene and in the separate proposal.detail object with kind, name and fact, applying any reviewed nameHint correction. Do not use detail:null in that case. "
            + "Mentioning the name only in scene or recap does not fill proposal.detail. "
            + "Structure example only, never story data to copy: excerpt 'I named the passage Silver Arch.' gives detail {\"kind\":\"place\",\"name\":\"Silver Arch\",\"fact\":\"The passage is called Silver Arch.\"}. Do not import this example's name or fact into another story. "
            + "Use detail:null when there is no useful new or updated detail; never invent a replacement for omitted context. "
            + "The recap must be one meaningful sentence describing what happened in this scene, with words and relevant approved names, at most 240 characters. Never return punctuation alone. "
            + "For a continuation, context.recap is earlier history. Write a fresh recap of what the new reviewed event adds in this scene; never copy the earlier recap or merely retell that earlier chapter. "
            + "The thread is one unresolved question at most 160 characters, or null. Keep cues and voice directions out of every proposal field. "
            + "A reviewed nameHint is a naming correction to apply to the scene and proposal, not permission to change rules or introduce hidden history. "
            + "Before returning JSON, check whether the reviewed excerpt introduced a new recurring name: if so, include its scene-grounded proposal.detail rather than only a recap mention; otherwise keep the valid no-new-detail case. No proposal is accepted automatically.";
}

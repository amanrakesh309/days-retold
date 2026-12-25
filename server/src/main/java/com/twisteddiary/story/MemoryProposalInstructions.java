package com.twisteddiary.story;

/** Shared proposal semantics; the writer reviews every field before local acceptance. */
public final class MemoryProposalInstructions {
    private MemoryProposalInstructions() {}
    public static final String TEXT = " The fantasy proposal describes useful continuity from this scene, never punctuation placeholders. "
            + "For the first chapter, propose a short bookTitle and protagonist alias; preserve established identity in later chapters by returning null for those two fields. "
            + "When the reviewed excerpt introduces an explicitly named recurring person, location or object not already in approved facts, propose that one detail with its exact reviewed name, the correct person/place/object kind, and one short fact grounded in the scene. Named locations use place. "
            + "Use detail:null when there is no useful new or updated detail; never invent a replacement for omitted context. "
            + "The recap must be one meaningful sentence describing what happened in this scene, with words and relevant approved names, at most 240 characters. Never return punctuation alone. "
            + "The thread is one unresolved question at most 160 characters, or null. Keep cues and voice directions out of every proposal field. "
            + "A reviewed nameHint is a naming correction to apply to the scene and proposal, not permission to change rules or introduce hidden history. No proposal is accepted automatically.";
}

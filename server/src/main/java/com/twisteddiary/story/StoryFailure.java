package com.twisteddiary.story;

/** Only fixed safe categories cross the application boundary. Never attach provider bodies or content. */
public final class StoryFailure extends RuntimeException {
    public enum HindiTitleField {
        SCENE_TITLE("title"), BOOK_TITLE("proposal.bookTitle");
        private final String path;
        HindiTitleField(String path) { this.path = path; }
        public String path() { return path; }
    }
    private final int status;
    private final String code;
    private final boolean retryable;
    private final HindiTitleField hindiTitleField;
    public StoryFailure(int status, String code, boolean retryable) {
        this(status, code, retryable, null);
    }
    private StoryFailure(int status, String code, boolean retryable, HindiTitleField field) {
        super(code, null, false, false);
        this.status = status;
        this.code = code;
        this.retryable = retryable;
        this.hindiTitleField = field;
    }
    public static StoryFailure hindiTitleMismatch(HindiTitleField field) {
        return new StoryFailure(502, "STORY_LANGUAGE_MISMATCH", false, java.util.Objects.requireNonNull(field));
    }
    public int status() { return status; }
    public String code() { return code; }
    public boolean retryable() { return retryable; }
    public HindiTitleField hindiTitleField() { return hindiTitleField; }
}

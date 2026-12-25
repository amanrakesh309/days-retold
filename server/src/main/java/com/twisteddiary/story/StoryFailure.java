package com.twisteddiary.story;

/** Only fixed safe categories cross the application boundary. Never attach provider bodies or content. */
public final class StoryFailure extends RuntimeException {
    private final int status;
    private final String code;
    private final boolean retryable;
    public StoryFailure(int status, String code, boolean retryable) {
        super(code, null, false, false);
        this.status = status;
        this.code = code;
        this.retryable = retryable;
    }
    public int status() { return status; }
    public String code() { return code; }
    public boolean retryable() { return retryable; }
}

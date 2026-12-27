package com.twisteddiary.live;

/** Safe diagnostic code only; never retain configuration, credentials or native exception text. */
public final class LiveSessionFailure extends RuntimeException {
    private final String code;
    public LiveSessionFailure(String code) { super(code); this.code = code; }
    public String code() { return code; }
}

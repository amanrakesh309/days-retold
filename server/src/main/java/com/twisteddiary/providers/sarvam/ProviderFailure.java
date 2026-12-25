package com.twisteddiary.providers.sarvam;

/** Safe categories only: no provider response, input, credential or nested exception is retained. */
public final class ProviderFailure extends RuntimeException {
    private final int status;
    private final String code;
    private final boolean uncertainDebit;
    public ProviderFailure(int status, String code, boolean uncertainDebit) {
        super(code, null, false, false);
        this.status = status;
        this.code = code;
        this.uncertainDebit = uncertainDebit;
    }
    public int status() { return status; }
    public String code() { return code; }
    public boolean uncertainDebit() { return uncertainDebit; }
}

package com.twisteddiary.providers.sarvam;

/** Safe categories only: no provider response, input, credential or nested exception is retained. */
public final class ProviderFailure extends RuntimeException {
    public enum Category { HTTP, DNS, TLS, CONNECT, TIMEOUT, CONNECTION, RESPONSE, OTHER }
    public enum ProviderCode { NONE, INVALID_API_KEY, INVALID_REQUEST, UNPROCESSABLE_ENTITY, NOT_FOUND, INSUFFICIENT_QUOTA,
        RATE_LIMIT_EXCEEDED, MODEL_RATE_LIMIT_EXCEEDED, SEAT_BUDGET_EXHAUSTED, INTERNAL_SERVER_ERROR, UNKNOWN }
    private final int status;
    private final String code;
    private final boolean uncertainDebit;
    private final int upstreamStatus;
    private final ProviderCode providerCode;
    public ProviderFailure(int status, String code, boolean uncertainDebit) {
        this(status, code, uncertainDebit, 0);
    }
    public ProviderFailure(int status, String code, boolean uncertainDebit, int upstreamStatus) {
        this(status, code, uncertainDebit, upstreamStatus, ProviderCode.NONE);
    }
    public ProviderFailure(int status, String code, boolean uncertainDebit, int upstreamStatus, ProviderCode providerCode) {
        super(code, null, false, false);
        this.status = status;
        this.code = code;
        this.uncertainDebit = uncertainDebit;
        this.upstreamStatus = upstreamStatus >= 100 && upstreamStatus <= 599 ? upstreamStatus : 0;
        this.providerCode = providerCode == null ? ProviderCode.UNKNOWN : providerCode;
    }
    public int status() { return status; }
    public String code() { return code; }
    public boolean uncertainDebit() { return uncertainDebit; }
    /** Numeric protocol metadata only; zero means no retained HTTP status. */
    public int upstreamStatus() { return upstreamStatus; }
    public ProviderCode providerCode() { return providerCode; }
    public Category category() {
        return switch (code) {
            case "PROVIDER_DNS_FAILED" -> Category.DNS;
            case "PROVIDER_TLS_FAILED" -> Category.TLS;
            case "PROVIDER_CONNECT_FAILED" -> Category.CONNECT;
            case "PROVIDER_TIMEOUT" -> Category.TIMEOUT;
            case "PROVIDER_CONNECTION_FAILED" -> Category.CONNECTION;
            case "INVALID_PROVIDER_RESPONSE" -> Category.RESPONSE;
            default -> upstreamStatus==0?Category.OTHER:Category.HTTP;
        };
    }
}

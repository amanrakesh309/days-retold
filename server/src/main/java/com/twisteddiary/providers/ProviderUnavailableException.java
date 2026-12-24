package com.twisteddiary.providers;

public final class ProviderUnavailableException extends RuntimeException {
    public ProviderUnavailableException() {
        super("This provider operation is unavailable in the foundation phase.");
    }
}

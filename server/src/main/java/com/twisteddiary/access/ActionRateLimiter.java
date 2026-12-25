package com.twisteddiary.access;

import java.time.Clock;

/** A single-operator, process-wide limiter; no user address or identity is retained. */
public final class ActionRateLimiter {
    private final Clock clock;
    private final int limit;
    private long window;
    private int count;
    public ActionRateLimiter(Clock clock, int limit) { this.clock = clock; this.limit = limit; }
    public synchronized boolean permit() {
        long now = clock.millis() / 60_000;
        if (now != window) { window = now; count = 0; }
        if (count >= limit) return false;
        count++;
        return true;
    }
}

package com.twisteddiary.budget;

/** Independent event allowances; the ten-credit buffer is deliberately absent. */
public enum Allowance {
    INTEGRATION(30_000_000), BETA(20_000_000), DEMONSTRATION(40_000_000);
    private final long ceiling;
    Allowance(long ceiling) { this.ceiling = ceiling; }
    public long ceiling() { return ceiling; }
}

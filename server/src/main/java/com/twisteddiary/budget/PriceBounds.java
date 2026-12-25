package com.twisteddiary.budget;

import java.math.BigInteger;
import java.util.Map;

/** Explicit final credit-subunit rates, including verified conversion, taxes and billing rules. No defaults. */
public final class PriceBounds {
    public record Rate(long numeratorSubunits, long denominatorUnits, long minimumSubunits) {
        public Rate {
            if (numeratorSubunits <= 0 || denominatorUnits <= 0 || minimumSubunits < 0) throw unavailable();
        }
        long bound(long units) {
            if (units <= 0) throw unavailable();
            BigInteger denominator = BigInteger.valueOf(denominatorUnits);
            BigInteger amount = BigInteger.valueOf(units).multiply(BigInteger.valueOf(numeratorSubunits))
                .add(denominator.subtract(BigInteger.ONE)).divide(denominator);
            try { return Math.max(minimumSubunits, amount.longValueExact()); }
            catch (ArithmeticException overflow) { throw unavailable(); }
        }
    }
    private final Map<Service, Rate> rates;
    private final Rate storyInput;
    private final Rate storyOutput;
    public PriceBounds(Map<Service, Rate> rates, Rate storyInput, Rate storyOutput) {
        this.rates = Map.copyOf(rates); this.storyInput = storyInput; this.storyOutput = storyOutput;
    }
    public static PriceBounds unconfigured() { return new PriceBounds(Map.of(), null, null); }
    public long charge(Service service, long units) {
        Rate rate = rates.get(service);
        if (rate == null) throw unavailable();
        return rate.bound(units);
    }
    /** Caller supplies a bound for the entire serialized prompt and every billed output/reasoning token. */
    public long story(long inputBound, long billedOutputBound) {
        if (storyInput == null || storyOutput == null) throw unavailable();
        try { return Math.addExact(storyInput.bound(inputBound), storyOutput.bound(billedOutputBound)); }
        catch (ArithmeticException overflow) { throw unavailable(); }
    }
    private static BudgetFailure unavailable() { return new BudgetFailure("PRICE_UNAVAILABLE", 503); }
}

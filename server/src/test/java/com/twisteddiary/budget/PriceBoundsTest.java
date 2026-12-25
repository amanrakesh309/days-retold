package com.twisteddiary.budget;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import org.junit.jupiter.api.Test;

class PriceBoundsTest {
    @Test void roundsUpAndAppliesTheVerifiedMinimumRatherThanRoundingDown() {
        PriceBounds prices = new PriceBounds(Map.of(Service.TRANSLATION, new PriceBounds.Rate(2, 3, 5)), null, null);
        assertEquals(5, prices.charge(Service.TRANSLATION, 1));
        assertEquals(6, prices.charge(Service.TRANSLATION, 8));
    }
    @Test void unknownPriceCannotProduceAReservationBound() {
        assertEquals("PRICE_UNAVAILABLE", assertThrows(BudgetFailure.class,
            () -> PriceBounds.unconfigured().charge(Service.NARRATION, 500)).code());
    }
    @Test void storyIncludesTheEntireInputBoundAndBilledOutputBound() {
        PriceBounds prices = new PriceBounds(Map.of(), new PriceBounds.Rate(5, 3, 0), new PriceBounds.Rate(7, 3, 0));
        assertEquals(11, prices.story(2, 3));
    }
    @Test void oversizedBoundsFailClosedInsteadOfWrappingOrBecomingFree() {
        PriceBounds prices = new PriceBounds(Map.of(Service.TRANSCRIPTION, new PriceBounds.Rate(Long.MAX_VALUE, 1, 0)), null, null);
        assertThrows(BudgetFailure.class, () -> prices.charge(Service.TRANSCRIPTION, 2));
        assertThrows(BudgetFailure.class, () -> prices.charge(Service.TRANSCRIPTION, 0));
    }
}

<?php

final class DeliveryFeeCalculator
{
    public static function calculate(
        float $distanceKm,
        array $feeTiers,
        float $manualQuoteAboveKm
    ): ?int {
        if ($distanceKm < 0 || $distanceKm > $manualQuoteAboveKm) {
            return null;
        }

        foreach ($feeTiers as $tier) {
            if (
                !isset($tier['max_km'], $tier['fee_etb'])
                || !is_numeric($tier['max_km'])
                || !is_numeric($tier['fee_etb'])
            ) {
                throw new InvalidArgumentException('Delivery fee tiers must have numeric max_km and fee_etb values.');
            }

            if ($distanceKm <= (float) $tier['max_km']) {
                return (int) $tier['fee_etb'];
            }
        }

        return null;
    }
}

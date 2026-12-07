<?php

use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../src/DeliveryFeeCalculator.php';

final class DeliveryFeeCalculatorTest extends TestCase
{
    private const TIERS = [
        ['max_km' => 5, 'fee_etb' => 100],
        ['max_km' => 10, 'fee_etb' => 150],
        ['max_km' => 20, 'fee_etb' => 250],
        ['max_km' => 30, 'fee_etb' => 350],
    ];

    public function testDistanceBoundariesUseTheExpectedFeeTier(): void
    {
        self::assertSame(100, DeliveryFeeCalculator::calculate(5, self::TIERS, 30));
        self::assertSame(150, DeliveryFeeCalculator::calculate(5.01, self::TIERS, 30));
        self::assertSame(150, DeliveryFeeCalculator::calculate(10, self::TIERS, 30));
        self::assertSame(250, DeliveryFeeCalculator::calculate(10.01, self::TIERS, 30));
        self::assertSame(350, DeliveryFeeCalculator::calculate(30, self::TIERS, 30));
    }

    public function testDistancesOverThirtyKilometresRequireManualQuote(): void
    {
        self::assertNull(DeliveryFeeCalculator::calculate(30.01, self::TIERS, 30));
    }
}

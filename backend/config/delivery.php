<?php

$environmentNumber = static function (string $name): ?float {
    $value = getenv($name);

    if ($value === false || trim($value) === '' || !is_numeric($value)) {
        return null;
    }

    return (float) $value;
};

return [
    'google_maps_server_api_key' => getenv('GOOGLE_MAPS_SERVER_API_KEY') ?: '',
    'shop_origin' => [
        'latitude' => $environmentNumber('DELIVERY_SHOP_LAT'),
        'longitude' => $environmentNumber('DELIVERY_SHOP_LNG'),
    ],
    'allowed_frontend_origin' => getenv('DELIVERY_ALLOWED_ORIGIN') ?: 'http://localhost:5173',
    'fee_tiers' => [
        ['max_km' => 5, 'fee_etb' => 100],
        ['max_km' => 10, 'fee_etb' => 150],
        ['max_km' => 20, 'fee_etb' => 250],
        ['max_km' => 30, 'fee_etb' => 350],
    ],
    'manual_quote_above_km' => 30,
];

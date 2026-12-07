<?php

$config = require __DIR__ . '/../config/delivery.php';
require_once __DIR__ . '/../src/DeliveryFeeCalculator.php';

header('Content-Type: application/json; charset=utf-8');
header('Vary: Origin');

$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigin = $config['allowed_frontend_origin'];

if ($requestOrigin !== '' && $requestOrigin !== $allowedOrigin) {
    http_response_code(403);
    echo json_encode(['message' => 'This origin is not allowed.']);
    exit;
}

if ($requestOrigin !== '') {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
}

header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST, OPTIONS');
    echo json_encode(['message' => 'Use POST to request a delivery quote.']);
    exit;
}

$request = json_decode(file_get_contents('php://input'), true);

if (!is_array($request)) {
    http_response_code(400);
    echo json_encode(['message' => 'A valid JSON request body is required.']);
    exit;
}

$latitude = $request['latitude'] ?? null;
$longitude = $request['longitude'] ?? null;
$selectedCountryCode = strtoupper(trim((string) ($request['countryCode'] ?? '')));

if (
    !is_numeric($latitude)
    || !is_numeric($longitude)
    || (float) $latitude < -90
    || (float) $latitude > 90
    || (float) $longitude < -180
    || (float) $longitude > 180
    || !preg_match('/^[A-Z]{2}$/', $selectedCountryCode)
) {
    http_response_code(422);
    echo json_encode(['message' => 'A valid destination and two-letter country code are required.']);
    exit;
}

$latitude = (float) $latitude;
$longitude = (float) $longitude;

if ($selectedCountryCode !== 'ET') {
    echo json_encode([
        'status' => 'manual_quote',
        'countryCode' => $selectedCountryCode,
        'distanceKm' => null,
        'feeEtb' => null,
        'message' => 'International delivery requires a separate shipping quote.',
    ]);
    exit;
}

if (
    $config['google_maps_server_api_key'] === ''
    || $config['shop_origin']['latitude'] === null
    || $config['shop_origin']['longitude'] === null
) {
    http_response_code(503);
    echo json_encode([
        'message' => 'Delivery quoting is not configured. Set the server Maps key and shop coordinates.',
    ]);
    exit;
}

if (!function_exists('curl_init')) {
    http_response_code(503);
    echo json_encode(['message' => 'The PHP cURL extension is required for delivery quotes.']);
    exit;
}

$googleRequest = static function (string $url, array $headers = [], ?array $body = null): array {
    $curl = curl_init($url);
    $requestHeaders = array_merge(['Accept: application/json'], $headers);
    $options = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => $requestHeaders,
    ];

    if ($body !== null) {
        $options[CURLOPT_POST] = true;
        $options[CURLOPT_POSTFIELDS] = json_encode($body);
        $options[CURLOPT_HTTPHEADER][] = 'Content-Type: application/json';
    }

    curl_setopt_array($curl, $options);
    $responseBody = curl_exec($curl);
    $httpStatus = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);

    if ($responseBody === false) {
        error_log('Google Maps request failed: ' . curl_error($curl));
        curl_close($curl);
        http_response_code(502);
        echo json_encode(['message' => 'The delivery location service is temporarily unavailable.']);
        exit;
    }

    curl_close($curl);
    $response = json_decode($responseBody, true);

    if ($httpStatus < 200 || $httpStatus >= 300 || !is_array($response)) {
        error_log('Google Maps returned HTTP ' . $httpStatus . '.');
        http_response_code(502);
        echo json_encode(['message' => 'The delivery location service could not verify this route.']);
        exit;
    }

    return $response;
};

$apiKey = $config['google_maps_server_api_key'];
$geocodeUrl = 'https://maps.googleapis.com/maps/api/geocode/json?latlng='
    . rawurlencode($latitude . ',' . $longitude)
    . '&key=' . rawurlencode($apiKey);
$geocodeResponse = $googleRequest($geocodeUrl);
$geocodeStatus = $geocodeResponse['status'] ?? '';
$geocodeResult = $geocodeResponse['results'][0] ?? null;

if ($geocodeStatus !== 'OK' || !is_array($geocodeResult)) {
    error_log('Google Geocoding API status: ' . (string) $geocodeStatus);
    http_response_code(422);
    echo json_encode(['message' => 'Google Maps could not verify the selected delivery location.']);
    exit;
}

$verifiedCountryCode = null;
foreach ($geocodeResult['address_components'] ?? [] as $component) {
    if (in_array('country', $component['types'] ?? [], true)) {
        $verifiedCountryCode = strtoupper((string) ($component['short_name'] ?? ''));
        break;
    }
}

if ($verifiedCountryCode !== 'ET') {
    echo json_encode([
        'status' => 'manual_quote',
        'countryCode' => $verifiedCountryCode,
        'formattedAddress' => $geocodeResult['formatted_address'] ?? null,
        'distanceKm' => null,
        'feeEtb' => null,
        'message' => 'International delivery requires a separate shipping quote.',
    ]);
    exit;
}

$routeUrl = 'https://routes.googleapis.com/directions/v2:computeRoutes?key=' . rawurlencode($apiKey);
$routeResponse = $googleRequest(
    $routeUrl,
    ['X-Goog-FieldMask: routes.distanceMeters'],
    [
        'origin' => [
            'location' => [
                'latLng' => [
                    'latitude' => $config['shop_origin']['latitude'],
                    'longitude' => $config['shop_origin']['longitude'],
                ],
            ],
        ],
        'destination' => [
            'location' => [
                'latLng' => [
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                ],
            ],
        ],
        'travelMode' => 'DRIVE',
        'routingPreference' => 'TRAFFIC_UNAWARE',
    ]
);
$distanceMeters = $routeResponse['routes'][0]['distanceMeters'] ?? null;

if (!is_numeric($distanceMeters) || (float) $distanceMeters < 0) {
    http_response_code(422);
    echo json_encode(['message' => 'Google Maps could not calculate a driving route to this location.']);
    exit;
}

$distanceKm = (float) $distanceMeters / 1000;

if ($distanceKm > $config['manual_quote_above_km']) {
    echo json_encode([
        'status' => 'manual_quote',
        'countryCode' => 'ET',
        'formattedAddress' => $geocodeResult['formatted_address'] ?? null,
        'distanceKm' => round($distanceKm, 2),
        'feeEtb' => null,
        'message' => 'This delivery is over 30 km and requires a manual quote.',
    ]);
    exit;
}

$feeEtb = DeliveryFeeCalculator::calculate(
    $distanceKm,
    $config['fee_tiers'],
    $config['manual_quote_above_km']
);

if ($feeEtb === null) {
    http_response_code(500);
    echo json_encode(['message' => 'No delivery fee tier is configured for this route.']);
    exit;
}

echo json_encode([
    'status' => 'quoted',
    'countryCode' => 'ET',
    'formattedAddress' => $geocodeResult['formatted_address'] ?? null,
    'distanceKm' => round($distanceKm, 2),
    'feeEtb' => $feeEtb,
    'currency' => 'ETB',
]);

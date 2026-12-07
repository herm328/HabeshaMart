<?php

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Vary: Authorization');

function respondMobilePaymentMethods(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    exit;
}

$bridgeToken = getenv('SUPERAPP_BRIDGE_TOKEN');
if (!is_string($bridgeToken) || strlen($bridgeToken) < 32) {
    respondMobilePaymentMethods(['message' => 'Mobile payment settings are not configured.'], 503);
}

$authorization = $_SERVER['HTTP_AUTHORIZATION']
    ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
    ?? '';
if (!is_string($authorization) || !hash_equals('Bearer ' . $bridgeToken, $authorization)) {
    respondMobilePaymentMethods(['message' => 'Authentication required.'], 401);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    respondMobilePaymentMethods(['message' => 'Method not allowed.'], 405);
}

try {
    require __DIR__ . '/../config/database.php';
    $rows = $pdo->query(
        'SELECT gateway_code, display_name, is_enabled, supported_currencies_json
         FROM admin_payment_gateways
         ORDER BY gateway_code'
    )->fetchAll();

    $providers = [];
    foreach ($rows as $row) {
        $currencies = json_decode(
            $row['supported_currencies_json'],
            true,
            512,
            JSON_THROW_ON_ERROR
        );
        if (!is_array($currencies)) {
            throw new RuntimeException('Stored payment currencies are invalid.');
        }

        $providers[] = [
            'code' => $row['gateway_code'],
            'name' => $row['display_name'],
            'adminEnabled' => (int) $row['is_enabled'] === 1,
            'currencies' => array_values(array_filter(
                $currencies,
                static fn ($currency): bool => is_string($currency)
            )),
        ];
    }

    respondMobilePaymentMethods([
        'providers' => $providers,
        'checkoutAvailable' => false,
        'ledgerAvailable' => false,
    ]);
} catch (Throwable $exception) {
    error_log('SuperApp payment-method bridge failed: ' . $exception->getMessage());
    respondMobilePaymentMethods(['message' => 'Could not load payment method settings.'], 503);
}

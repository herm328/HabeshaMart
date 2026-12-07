<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

function gatewayEncryptionSecret(): string
{
    $secret = getenv('PAYMENT_SECRET_ENCRYPTION_KEY');

    if (!is_string($secret) || strlen($secret) < 32 || !extension_loaded('openssl')) {
        throw new RuntimeException(
            'PAYMENT_SECRET_ENCRYPTION_KEY must be configured with at least 32 characters and OpenSSL enabled.'
        );
    }

    return hash('sha256', $secret, true);
}

function encryptGatewayCredentials(array $credentials, string $key): string
{
    $iv = random_bytes(12);
    $tag = '';
    $plainText = json_encode($credentials, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    $cipherText = openssl_encrypt(
        $plainText,
        'aes-256-gcm',
        $key,
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );

    if (!is_string($cipherText)) {
        throw new RuntimeException('Could not encrypt payment gateway credentials.');
    }

    return base64_encode($iv . $tag . $cipherText);
}

function decryptGatewayCredentials(string $encrypted, string $key): array
{
    $packed = base64_decode($encrypted, true);
    if (!is_string($packed) || strlen($packed) <= 28) {
        throw new RuntimeException('Stored payment gateway credentials are invalid.');
    }

    $plainText = openssl_decrypt(
        substr($packed, 28),
        'aes-256-gcm',
        $key,
        OPENSSL_RAW_DATA,
        substr($packed, 0, 12),
        substr($packed, 12, 16)
    );

    if (!is_string($plainText)) {
        throw new RuntimeException('Could not decrypt payment gateway credentials. Check the encryption key.');
    }

    $credentials = json_decode($plainText, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($credentials)) {
        throw new RuntimeException('Stored payment gateway credentials are invalid.');
    }

    return $credentials;
}

function gatewayResponse(array $row): array
{
    $currencies = json_decode($row['supported_currencies_json'], true, 512, JSON_THROW_ON_ERROR);

    return [
        'code' => $row['gateway_code'],
        'name' => $row['display_name'],
        'enabled' => (bool) $row['is_enabled'],
        'environment' => $row['environment'],
        'currencies' => is_array($currencies) ? $currencies : [],
        'apiKeyConfigured' => (bool) $row['api_key_configured'],
        'publicKeyConfigured' => (bool) $row['public_key_configured'],
    ];
}

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $gateways = $pdo->query(
            'SELECT gateway_code, display_name, is_enabled, environment,
                    supported_currencies_json, api_key_configured, public_key_configured
             FROM admin_payment_gateways ORDER BY gateway_code'
        )->fetchAll();
        $secret = getenv('PAYMENT_SECRET_ENCRYPTION_KEY');
        $encryptionConfigured = is_string($secret)
            && strlen($secret) >= 32
            && extension_loaded('openssl');

        AdminAuth::respond([
            'gateways' => array_map('gatewayResponse', $gateways),
            'secretEncryptionConfigured' => $encryptionConfigured,
        ]);
    }

    if ($method !== 'PUT') {
        header('Allow: GET, PUT, OPTIONS');
        AdminAuth::respond(['message' => 'Method not allowed.'], 405);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();
    $gatewayCode = trim((string) ($body['gatewayCode'] ?? ''));
    $enabled = $body['enabled'] ?? null;
    $environment = $body['environment'] ?? null;
    $clearCredentials = $body['clearCredentials'] ?? false;

    if (!preg_match('/^[a-z0-9_]{2,60}$/', $gatewayCode)) {
        AdminAuth::respond(['message' => 'Choose a supported payment gateway.'], 422);
    }
    if (!is_bool($enabled) || !in_array($environment, ['sandbox', 'live'], true)) {
        AdminAuth::respond(['message' => 'Gateway status and environment are required.'], 422);
    }
    if (!is_bool($clearCredentials)) {
        AdminAuth::respond(['message' => 'Credential clear flag must be true or false.'], 422);
    }

    $statement = $pdo->prepare(
        'SELECT gateway_code, display_name, is_enabled, environment, supported_currencies_json,
                credentials_ciphertext, api_key_configured, public_key_configured
         FROM admin_payment_gateways WHERE gateway_code = :gateway_code LIMIT 1'
    );
    $statement->execute(['gateway_code' => $gatewayCode]);
    $current = $statement->fetch();
    if (!$current) {
        AdminAuth::respond(['message' => 'Payment gateway not found.'], 404);
    }

    $apiKey = $body['apiKey'] ?? null;
    $publicKey = $body['publicKey'] ?? null;
    foreach (['apiKey' => $apiKey, 'publicKey' => $publicKey] as $field => $value) {
        if ($value !== null && !is_string($value)) {
            AdminAuth::respond(['message' => 'Gateway credentials must be text values.'], 422);
        }
        if (is_string($value) && strlen($value) > 4096) {
            AdminAuth::respond(['message' => 'Gateway credentials must not exceed 4096 characters.'], 422);
        }
    }

    $apiKey = is_string($apiKey) ? trim($apiKey) : '';
    $publicKey = is_string($publicKey) ? trim($publicKey) : '';
    $credentialsChanged = $clearCredentials || $apiKey !== '' || $publicKey !== '';
    if ($clearCredentials && ($apiKey !== '' || $publicKey !== '')) {
        AdminAuth::respond(['message' => 'Clear saved credentials or replace them, not both at once.'], 422);
    }

    $ciphertext = $current['credentials_ciphertext'];
    $hasApiKey = (bool) $current['api_key_configured'];
    $hasPublicKey = (bool) $current['public_key_configured'];

    if ($clearCredentials) {
        $ciphertext = null;
        $hasApiKey = false;
        $hasPublicKey = false;
    } elseif ($apiKey !== '' || $publicKey !== '') {
        $encryptionSecret = getenv('PAYMENT_SECRET_ENCRYPTION_KEY');
        if (!is_string($encryptionSecret) || strlen($encryptionSecret) < 32 || !extension_loaded('openssl')) {
            AdminAuth::respond(
                ['message' => 'Configure PAYMENT_SECRET_ENCRYPTION_KEY (at least 32 characters) and enable OpenSSL before saving gateway credentials.'],
                503
            );
        }
        $key = gatewayEncryptionSecret();
        $credentials = $ciphertext === null
            ? ['apiKey' => '', 'publicKey' => '']
            : decryptGatewayCredentials($ciphertext, $key);
        $credentials['apiKey'] = $apiKey !== '' ? $apiKey : (string) ($credentials['apiKey'] ?? '');
        $credentials['publicKey'] = $publicKey !== '' ? $publicKey : (string) ($credentials['publicKey'] ?? '');
        $ciphertext = encryptGatewayCredentials($credentials, $key);
        $hasApiKey = $credentials['apiKey'] !== '';
        $hasPublicKey = $credentials['publicKey'] !== '';
    }

    if ($enabled && $environment === 'live' && !$hasApiKey) {
        AdminAuth::respond(
            ['message' => 'Configure an API key before enabling this gateway in live mode.'],
            422
        );
    }

    $pdo->beginTransaction();
    $update = $pdo->prepare(
        'UPDATE admin_payment_gateways
         SET is_enabled = :is_enabled,
             environment = :environment,
             credentials_ciphertext = :credentials_ciphertext,
             api_key_configured = :api_key_configured,
             public_key_configured = :public_key_configured,
             updated_by = :updated_by
         WHERE gateway_code = :gateway_code'
    );
    $update->execute([
        'is_enabled' => $enabled ? 1 : 0,
        'environment' => $environment,
        'credentials_ciphertext' => $ciphertext,
        'api_key_configured' => $hasApiKey ? 1 : 0,
        'public_key_configured' => $hasPublicKey ? 1 : 0,
        'updated_by' => $actor['id'],
        'gateway_code' => $gatewayCode,
    ]);

    AdminAuth::audit(
        $pdo,
        $actor['id'],
        'admin.payment_gateway_updated',
        'payment_gateway',
        $gatewayCode,
        [
            'enabled' => $enabled,
            'environment' => $environment,
            'credentialsChanged' => $credentialsChanged,
        ]
    );
    $pdo->commit();

    $statement->execute(['gateway_code' => $gatewayCode]);
    AdminAuth::respond([
        'success' => true,
        'gateway' => gatewayResponse($statement->fetch()),
    ]);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Admin payment gateway request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update payment gateway settings.'], 503);
}

<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $commission = $pdo->query(
            "SELECT setting_value FROM platform_settings
             WHERE setting_key = 'default_commission_percent'"
        )->fetchColumn();

        AdminAuth::respond([
            'defaultCommissionPercent' => $commission === false
                ? 10.0
                : (float) $commission,
        ]);
    }

    if ($method !== 'PUT') {
        header('Allow: GET, PUT, OPTIONS');
        AdminAuth::respond(['message' => 'Method not allowed.'], 405);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();
    $commission = filter_var(
        $body['defaultCommissionPercent'] ?? null,
        FILTER_VALIDATE_FLOAT
    );

    if ($commission === false || $commission < 0 || $commission > 100) {
        AdminAuth::respond(['message' => 'Commission must be between 0 and 100 percent.'], 422);
    }

    $value = number_format($commission, 2, '.', '');
    $statement = $pdo->prepare(
        "INSERT INTO platform_settings (setting_key, setting_value, updated_by)
         VALUES ('default_commission_percent', :value, :updated_by)
         ON DUPLICATE KEY UPDATE
            setting_value = VALUES(setting_value),
            updated_by = VALUES(updated_by)"
    );
    $statement->execute(['value' => $value, 'updated_by' => $actor['id']]);
    AdminAuth::audit(
        $pdo,
        $actor['id'],
        'admin.commission_updated',
        'platform_setting',
        'default_commission_percent',
        ['value' => $value]
    );

    AdminAuth::respond(['success' => true, 'defaultCommissionPercent' => (float) $value]);
} catch (Throwable $exception) {
    error_log('Admin settings request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update platform settings.'], 503);
}

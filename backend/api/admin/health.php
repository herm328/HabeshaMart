<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    AdminAuth::requireSuperAdmin($pdo);

    $databaseReady = (int) $pdo->query('SELECT 1')->fetchColumn() === 1;
    $adminTableCount = (int) $pdo->query(
        "SELECT COUNT(*) FROM information_schema.tables
         WHERE table_schema = DATABASE()
           AND table_name IN (
               'admin_users',
               'admin_login_attempts',
               'admin_audit_logs',
               'admin_api_keys',
               'platform_settings',
               'admin_category_commissions',
               'seller_kyc_reviews',
               'marketplace_disputes',
               'social_business_pages'
           )"
    )->fetchColumn();
    $schemaReady = $adminTableCount === 9;

    AdminAuth::respond([
        'status' => $databaseReady && $schemaReady ? 'healthy' : 'degraded',
        'checks' => [
            'api' => 'healthy',
            'database' => $databaseReady ? 'connected' : 'unavailable',
            'adminSchema' => $schemaReady ? 'ready' : 'incomplete',
        ],
        'phpVersion' => PHP_VERSION,
        'checkedAt' => gmdate(DATE_ATOM),
    ]);
} catch (Throwable $exception) {
    error_log('Admin health check failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load system health.'], 503);
}

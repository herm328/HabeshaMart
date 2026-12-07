<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    AdminAuth::requireSuperAdmin($pdo);

    $staff = (int) $pdo->query(
        "SELECT COUNT(*) FROM admin_users WHERE role = 'staff'"
    )->fetchColumn();
    $activeStaff = (int) $pdo->query(
        "SELECT COUNT(*) FROM admin_users WHERE role = 'staff' AND is_active = 1"
    )->fetchColumn();
    $activeKeys = (int) $pdo->query(
        'SELECT COUNT(*) FROM admin_api_keys WHERE revoked_at IS NULL'
    )->fetchColumn();
    $auditCount = (int) $pdo->query(
        'SELECT COUNT(*) FROM admin_audit_logs'
    )->fetchColumn();
    $commission = $pdo->query(
        "SELECT setting_value FROM platform_settings
         WHERE setting_key = 'default_commission_percent'"
    )->fetchColumn();
    $activity = $pdo->query(
        'SELECT l.id, l.action, l.subject_type, l.subject_id, l.created_at,
                u.display_name AS actor_name
         FROM admin_audit_logs l
         LEFT JOIN admin_users u ON u.id = l.actor_user_id
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT 10'
    )->fetchAll();

    AdminAuth::respond([
        'stats' => [
            'staff' => $staff,
            'activeStaff' => $activeStaff,
            'activeApiKeys' => $activeKeys,
            'auditEvents' => $auditCount,
        ],
        'defaultCommissionPercent' => $commission === false
            ? 10.0
            : (float) $commission,
        'recentActivity' => $activity,
        'shoppingMetrics' => [
            'status' => 'not_connected',
            'dailySales' => ['ETB' => null, 'USD' => null],
            'monthlySales' => ['ETB' => null, 'USD' => null],
            'orderCompletionRate' => null,
            'activeSellers' => null,
        ],
        'socialAppMetrics' => [
            'status' => 'not_connected',
            'walletVolume24h' => ['ETB' => null, 'USD' => null],
            'activeVoiceServers' => null,
            'activeVideoServers' => null,
            'apiP95LatencyMs' => null,
        ],
    ]);
} catch (Throwable $exception) {
    error_log('Admin overview request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load the admin control center.'], 503);
}

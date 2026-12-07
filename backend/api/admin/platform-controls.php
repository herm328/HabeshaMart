<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

function platformControlDefaults(): array
{
    return [
        'escrowPolicy' => [
            'releaseTrigger' => 'delivery_confirmed',
            'releaseDelayHours' => 24,
        ],
        'payoutPolicy' => [
            'manualReviewThresholds' => ['ETB' => 100000, 'USD' => 5000],
            'dailyCaps' => ['ETB' => 500000, 'USD' => 20000],
        ],
        'featureFlags' => [
            'pinterestBoards' => false,
            'liveSnaps' => false,
            'voiceCalls' => false,
            'videoCalls' => false,
        ],
        'moderationPolicy' => [
            'sensitivity' => 50,
            'blockUnsafeImages' => true,
            'blockNudity' => true,
            'blockSpam' => true,
        ],
    ];
}

function platformInteger(array $source, string $key, int $minimum, int $maximum, string $label): int
{
    $value = filter_var($source[$key] ?? null, FILTER_VALIDATE_INT);

    if ($value === false || $value < $minimum || $value > $maximum) {
        AdminAuth::respond(['message' => $label . ' is outside the allowed range.'], 422);
    }

    return $value;
}

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $settings = platformControlDefaults();
        $rows = $pdo->query(
            'SELECT setting_key, setting_json FROM admin_runtime_settings'
        )->fetchAll();

        $settingMap = [
            'escrow_policy' => 'escrowPolicy',
            'payout_policy' => 'payoutPolicy',
            'feature_flags' => 'featureFlags',
            'moderation_policy' => 'moderationPolicy',
        ];

        foreach ($rows as $row) {
            $section = $settingMap[$row['setting_key']] ?? null;

            if ($section !== null) {
                $decoded = json_decode($row['setting_json'], true, 512, JSON_THROW_ON_ERROR);
                if (is_array($decoded)) {
                    $settings[$section] = array_replace_recursive($settings[$section], $decoded);
                }
            }
        }

        AdminAuth::respond($settings);
    }

    if ($method !== 'PUT') {
        header('Allow: GET, PUT, OPTIONS');
        AdminAuth::respond(['message' => 'Method not allowed.'], 405);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();
    $escrow = $body['escrowPolicy'] ?? [];
    $payout = $body['payoutPolicy'] ?? [];
    $flags = $body['featureFlags'] ?? [];
    $moderation = $body['moderationPolicy'] ?? [];

    if (!is_array($escrow) || ($escrow['releaseTrigger'] ?? null) !== 'delivery_confirmed') {
        AdminAuth::respond(['message' => 'Escrow release must require delivery confirmation.'], 422);
    }

    $escrowPolicy = [
        'releaseTrigger' => 'delivery_confirmed',
        'releaseDelayHours' => platformInteger(
            $escrow,
            'releaseDelayHours',
            0,
            720,
            'Escrow release delay'
        ),
    ];

    if (!is_array($payout) || !is_array($payout['manualReviewThresholds'] ?? null) || !is_array($payout['dailyCaps'] ?? null)) {
        AdminAuth::respond(['message' => 'Payout thresholds and daily caps are required.'], 422);
    }

    $payoutPolicy = [
        'manualReviewThresholds' => [
            'ETB' => platformInteger($payout['manualReviewThresholds'], 'ETB', 0, 1000000000, 'ETB review threshold'),
            'USD' => platformInteger($payout['manualReviewThresholds'], 'USD', 0, 1000000, 'USD review threshold'),
        ],
        'dailyCaps' => [
            'ETB' => platformInteger($payout['dailyCaps'], 'ETB', 1, 1000000000, 'ETB daily cap'),
            'USD' => platformInteger($payout['dailyCaps'], 'USD', 1, 1000000, 'USD daily cap'),
        ],
    ];

    $flagKeys = ['pinterestBoards', 'liveSnaps', 'voiceCalls', 'videoCalls'];
    if (!is_array($flags)) {
        AdminAuth::respond(['message' => 'Feature flags must be an object.'], 422);
    }
    $featureFlags = [];
    foreach ($flagKeys as $flagKey) {
        if (!array_key_exists($flagKey, $flags) || !is_bool($flags[$flagKey])) {
            AdminAuth::respond(['message' => 'Every feature flag must be enabled or disabled.'], 422);
        }
        $featureFlags[$flagKey] = $flags[$flagKey];
    }

    if (!is_array($moderation)) {
        AdminAuth::respond(['message' => 'Moderation settings must be an object.'], 422);
    }
    $moderationPolicy = [
        'sensitivity' => platformInteger($moderation, 'sensitivity', 0, 100, 'Moderation sensitivity'),
    ];
    foreach (['blockUnsafeImages', 'blockNudity', 'blockSpam'] as $rule) {
        if (!array_key_exists($rule, $moderation) || !is_bool($moderation[$rule])) {
            AdminAuth::respond(['message' => 'Every moderation rule must be enabled or disabled.'], 422);
        }
        $moderationPolicy[$rule] = $moderation[$rule];
    }

    $sections = [
        'escrow_policy' => $escrowPolicy,
        'payout_policy' => $payoutPolicy,
        'feature_flags' => $featureFlags,
        'moderation_policy' => $moderationPolicy,
    ];

    $pdo->beginTransaction();
    $statement = $pdo->prepare(
        'INSERT INTO admin_runtime_settings (setting_key, setting_json, updated_by)
         VALUES (:setting_key, :setting_json, :updated_by)
         ON DUPLICATE KEY UPDATE
            setting_json = VALUES(setting_json),
            updated_by = VALUES(updated_by)'
    );

    foreach ($sections as $settingKey => $value) {
        $statement->execute([
            'setting_key' => $settingKey,
            'setting_json' => json_encode($value, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'updated_by' => $actor['id'],
        ]);
    }

    AdminAuth::audit(
        $pdo,
        $actor['id'],
        'admin.platform_controls_updated',
        'platform_setting',
        'finance-and-super-app',
        ['escrowPolicy' => $escrowPolicy, 'payoutPolicy' => $payoutPolicy, 'featureFlags' => $featureFlags, 'moderationPolicy' => $moderationPolicy]
    );
    $pdo->commit();

    AdminAuth::respond([
        'success' => true,
        'escrowPolicy' => $escrowPolicy,
        'payoutPolicy' => $payoutPolicy,
        'featureFlags' => $featureFlags,
        'moderationPolicy' => $moderationPolicy,
    ]);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Admin platform controls request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update super-app and finance controls.'], 503);
}

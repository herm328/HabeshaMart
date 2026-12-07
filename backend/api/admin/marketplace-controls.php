<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $categoryCommissions = $pdo->query(
            'SELECT category_key, category_label, commission_percent
             FROM admin_category_commissions
             ORDER BY category_label'
        )->fetchAll();

        foreach ($categoryCommissions as &$category) {
            $category['commission_percent'] = $category['commission_percent'] === null
                ? null
                : (float) $category['commission_percent'];
        }
        unset($category);

        $tagLimit = $pdo->query(
            "SELECT setting_value FROM platform_settings
             WHERE setting_key = 'max_shoppable_tags_per_post'"
        )->fetchColumn();
        $defaultCommission = $pdo->query(
            "SELECT setting_value FROM platform_settings
             WHERE setting_key = 'default_commission_percent'"
        )->fetchColumn();

        AdminAuth::respond([
            'categoryCommissions' => $categoryCommissions,
            'maxShoppableTagsPerPost' => $tagLimit === false ? 5 : (int) $tagLimit,
            'defaultCommissionPercent' => $defaultCommission === false
                ? 10.0
                : (float) $defaultCommission,
        ]);
    }

    if ($method !== 'PUT') {
        header('Allow: GET, PUT, OPTIONS');
        AdminAuth::respond(['message' => 'Method not allowed.'], 405);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();
    $categoryCommissions = $body['categoryCommissions'] ?? null;
    $tagLimit = filter_var(
        $body['maxShoppableTagsPerPost'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (
        !is_array($categoryCommissions)
        || $tagLimit === false
        || $tagLimit < 0
        || $tagLimit > 1000
    ) {
        AdminAuth::respond([
            'message' => 'Provide category fees and a tag limit between 0 and 1000.',
        ], 422);
    }

    $validatedCategories = [];
    foreach ($categoryCommissions as $category) {
        if (!is_array($category)) {
            AdminAuth::respond(['message' => 'Category fee data is invalid.'], 422);
        }

        $key = $category['categoryKey'] ?? null;
        $label = $category['categoryLabel'] ?? null;
        $commission = $category['commissionPercent'] ?? null;

        if (
            !is_string($key)
            || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $key)
            || !is_string($label)
            || trim($label) === ''
            || strlen($label) > 120
        ) {
            AdminAuth::respond(['message' => 'Category name or key is invalid.'], 422);
        }

        if ($commission !== null) {
            $commission = filter_var($commission, FILTER_VALIDATE_FLOAT);
            if ($commission === false || $commission < 0 || $commission > 100) {
                AdminAuth::respond([
                    'message' => 'Category commission must be between 0 and 100 percent.',
                ], 422);
            }
            $commission = number_format($commission, 2, '.', '');
        }

        $validatedCategories[] = [
            'key' => $key,
            'label' => trim($label),
            'commission' => $commission,
        ];
    }

    $pdo->beginTransaction();

    $categoryUpdate = $pdo->prepare(
        'INSERT INTO admin_category_commissions
            (category_key, category_label, commission_percent, updated_by)
         VALUES (:category_key, :category_label, :commission_percent, :updated_by)
         ON DUPLICATE KEY UPDATE
            category_label = VALUES(category_label),
            commission_percent = VALUES(commission_percent),
            updated_by = VALUES(updated_by)'
    );

    foreach ($validatedCategories as $category) {
        $categoryUpdate->execute([
            'category_key' => $category['key'],
            'category_label' => $category['label'],
            'commission_percent' => $category['commission'],
            'updated_by' => $actor['id'],
        ]);
        AdminAuth::audit(
            $pdo,
            $actor['id'],
            'admin.category_commission_updated',
            'product_category',
            $category['key'],
            ['commissionPercent' => $category['commission']]
        );
    }

    $tagSetting = $pdo->prepare(
        "INSERT INTO platform_settings (setting_key, setting_value, updated_by)
         VALUES ('max_shoppable_tags_per_post', :setting_value, :updated_by)
         ON DUPLICATE KEY UPDATE
            setting_value = VALUES(setting_value),
            updated_by = VALUES(updated_by)"
    );
    $tagSetting->execute([
        'setting_value' => (string) $tagLimit,
        'updated_by' => $actor['id'],
    ]);
    AdminAuth::audit(
        $pdo,
        $actor['id'],
        'admin.shoppable_tag_limit_updated',
        'platform_setting',
        'max_shoppable_tags_per_post',
        ['maxTags' => $tagLimit]
    );

    $pdo->commit();
    AdminAuth::respond(['success' => true]);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Marketplace controls request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update marketplace controls.'], 503);
}

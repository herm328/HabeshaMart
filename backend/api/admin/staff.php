<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $staff = $pdo->query(
            "SELECT id, display_name, email, permissions_json, is_active,
                    created_at, last_login_at
             FROM admin_users WHERE role = 'staff'
             ORDER BY created_at DESC"
        )->fetchAll();

        foreach ($staff as &$member) {
            $member['id'] = (int) $member['id'];
            $member['is_active'] = (bool) $member['is_active'];
            $member['permissions'] = json_decode($member['permissions_json'], true) ?: [];
            unset($member['permissions_json']);
        }
        unset($member);

        AdminAuth::respond(['staff' => $staff]);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();

    if ($method === 'POST') {
        $name = trim((string) ($body['displayName'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = $body['password'] ?? '';
        $permissions = $body['permissions'] ?? [];
        $allowedPermissions = [
            'growth:view',
            'seller:view',
            'shipping:view',
            'inventory:view',
        ];

        if (
            $name === ''
            || strlen($name) > 120
            || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || !is_string($password)
            || strlen($password) < 12
            || strlen($password) > 72
            || !is_array($permissions)
            || array_filter($permissions, static fn ($permission) => !is_string($permission)) !== []
        ) {
            AdminAuth::respond([
                'message' => 'Enter a name, valid email, a 12-72 byte password, and valid permissions.',
            ], 422);
        }

        $permissions = array_values(array_unique($permissions));

        if (array_diff($permissions, $allowedPermissions) !== []) {
            AdminAuth::respond(['message' => 'One or more staff permissions are invalid.'], 422);
        }

        $statement = $pdo->prepare(
            "INSERT INTO admin_users
                (display_name, email, email_normalized, password_hash, role, permissions_json)
             VALUES
                (:display_name, :email, :email_normalized, :password_hash, 'staff', :permissions_json)"
        );

        try {
            $statement->execute([
                'display_name' => $name,
                'email' => $email,
                'email_normalized' => $email,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                'permissions_json' => json_encode($permissions, JSON_THROW_ON_ERROR),
            ]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23000') {
                AdminAuth::respond(['message' => 'An admin account already uses that email.'], 409);
            }
            throw $exception;
        }

        $newId = (int) $pdo->lastInsertId();
        AdminAuth::audit($pdo, $actor['id'], 'admin.staff_created', 'admin_user', (string) $newId);
        AdminAuth::respond(['success' => true, 'id' => $newId], 201);
    }

    if ($method === 'PATCH') {
        $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);
        $active = $body['isActive'] ?? null;
        $permissions = $body['permissions'] ?? null;

        if (!$id || (!is_bool($active) && !is_array($permissions))) {
            AdminAuth::respond(['message' => 'A staff id and active state or permissions are required.'], 422);
        }

        if ((int) $id === $actor['id']) {
            AdminAuth::respond(['message' => 'You cannot change your own staff access here.'], 422);
        }

        $memberStatement = $pdo->prepare(
            "SELECT id FROM admin_users WHERE id = :id AND role = 'staff' LIMIT 1"
        );
        $memberStatement->execute(['id' => (int) $id]);

        if (!$memberStatement->fetchColumn()) {
            AdminAuth::respond(['message' => 'Staff account not found.'], 404);
        }

        if (is_bool($active)) {
            $update = $pdo->prepare(
                'UPDATE admin_users SET is_active = :is_active WHERE id = :id'
            );
            $update->execute(['is_active' => $active ? 1 : 0, 'id' => (int) $id]);
            $event = $active ? 'admin.staff_activated' : 'admin.staff_deactivated';
            AdminAuth::audit($pdo, $actor['id'], $event, 'admin_user', (string) $id);
        } else {
            $allowedPermissions = [
                'growth:view',
                'seller:view',
                'shipping:view',
                'inventory:view',
            ];
            if (
                !is_array($permissions)
                || array_filter($permissions, static fn ($permission) => !is_string($permission)) !== []
            ) {
                AdminAuth::respond(['message' => 'One or more staff permissions are invalid.'], 422);
            }
            $permissions = array_values(array_unique($permissions));

            if (array_diff($permissions, $allowedPermissions) !== []) {
                AdminAuth::respond(['message' => 'One or more staff permissions are invalid.'], 422);
            }

            $update = $pdo->prepare(
                'UPDATE admin_users SET permissions_json = :permissions WHERE id = :id'
            );
            $update->execute([
                'permissions' => json_encode($permissions, JSON_THROW_ON_ERROR),
                'id' => (int) $id,
            ]);
            AdminAuth::audit($pdo, $actor['id'], 'admin.staff_permissions_updated', 'admin_user', (string) $id);
        }

        AdminAuth::respond(['success' => true]);
    }

    header('Allow: GET, POST, PATCH, OPTIONS');
    AdminAuth::respond(['message' => 'Method not allowed.'], 405);
} catch (Throwable $exception) {
    error_log('Admin staff request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not update staff management.'], 503);
}

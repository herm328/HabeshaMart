<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $keys = $pdo->query(
            'SELECT id, name, key_prefix, created_at, last_used_at, revoked_at
             FROM admin_api_keys ORDER BY created_at DESC'
        )->fetchAll();

        foreach ($keys as &$key) {
            $key['id'] = (int) $key['id'];
        }
        unset($key);

        AdminAuth::respond(['apiKeys' => $keys]);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();

    if ($method === 'POST') {
        $name = trim((string) ($body['name'] ?? ''));

        if ($name === '' || strlen($name) > 120) {
            AdminAuth::respond(['message' => 'Enter a key name up to 120 characters.'], 422);
        }

        $plainKey = 'hm_' . bin2hex(random_bytes(32));
        $prefix = substr($plainKey, 0, 11);
        $statement = $pdo->prepare(
            'INSERT INTO admin_api_keys (name, key_prefix, key_hash, created_by)
             VALUES (:name, :key_prefix, :key_hash, :created_by)'
        );
        $statement->execute([
            'name' => $name,
            'key_prefix' => $prefix,
            'key_hash' => hash('sha256', $plainKey),
            'created_by' => $actor['id'],
        ]);

        $id = (int) $pdo->lastInsertId();
        AdminAuth::audit($pdo, $actor['id'], 'admin.api_key_created', 'api_key', (string) $id);
        AdminAuth::respond([
            'success' => true,
            'apiKey' => $plainKey,
            'id' => $id,
            'prefix' => $prefix,
        ], 201);
    }

    if ($method === 'DELETE') {
        $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);

        if (!$id) {
            AdminAuth::respond(['message' => 'A valid API key id is required.'], 422);
        }

        $statement = $pdo->prepare(
            'UPDATE admin_api_keys SET revoked_at = UTC_TIMESTAMP()
             WHERE id = :id AND revoked_at IS NULL'
        );
        $statement->execute(['id' => (int) $id]);

        if ($statement->rowCount() !== 1) {
            AdminAuth::respond(['message' => 'Active API key not found.'], 404);
        }

        AdminAuth::audit($pdo, $actor['id'], 'admin.api_key_revoked', 'api_key', (string) $id);
        AdminAuth::respond(['success' => true]);
    }

    header('Allow: GET, POST, DELETE, OPTIONS');
    AdminAuth::respond(['message' => 'Method not allowed.'], 405);
} catch (Throwable $exception) {
    error_log('Admin API key request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not manage API keys.'], 503);
}

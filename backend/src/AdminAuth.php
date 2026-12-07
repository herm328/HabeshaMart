<?php

final class AdminAuth
{
    public static function bootstrap(): void
    {
        $allowedOrigin = getenv('ADMIN_ALLOWED_ORIGIN')
            ?: (getenv('DELIVERY_ALLOWED_ORIGIN') ?: 'http://127.0.0.1:5173');
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

        header('Content-Type: application/json; charset=utf-8');
        header('Vary: Origin');

        if ($origin !== '' && !hash_equals($allowedOrigin, $origin)) {
            self::respond(['message' => 'Origin not allowed.'], 403);
        }

        if ($origin !== '') {
            header('Access-Control-Allow-Origin: ' . $allowedOrigin);
            header('Access-Control-Allow-Credentials: true');
        }

        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');

        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }

        session_name('enterprise_admin');
        session_set_cookie_params([
            'httponly' => true,
            'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
            'samesite' => 'Lax',
            'path' => '/',
        ]);
        session_start();
    }

    public static function respond(array $data, int $status = 200): never
    {
        http_response_code($status);
        echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        exit;
    }

    public static function readJsonBody(): array
    {
        try {
            $data = json_decode(
                file_get_contents('php://input'),
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (JsonException $exception) {
            self::respond(['message' => 'Request body must be valid JSON.'], 400);
        }

        if (!is_array($data)) {
            self::respond(['message' => 'Request body must be a JSON object.'], 400);
        }

        return $data;
    }

    public static function requireCsrf(): void
    {
        $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = $_SESSION['csrf_token'] ?? '';

        if (!is_string($expected) || $expected === '' || !hash_equals($expected, $provided)) {
            self::respond(['message' => 'Invalid security token. Refresh and try again.'], 403);
        }
    }

    public static function csrfToken(): string
    {
        if (!isset($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf_token'];
    }

    public static function currentUser(PDO $pdo): ?array
    {
        $userId = $_SESSION['admin_user_id'] ?? null;

        if (!is_int($userId) && !ctype_digit((string) $userId)) {
            return null;
        }

        $statement = $pdo->prepare(
            'SELECT id, display_name, email, role, permissions_json, is_active
             FROM admin_users WHERE id = :id LIMIT 1'
        );
        $statement->execute(['id' => (int) $userId]);
        $user = $statement->fetch();

        if (!$user || (int) $user['is_active'] !== 1) {
            self::destroySession();
            return null;
        }

        $permissions = json_decode($user['permissions_json'], true);
        $safePermissions = is_array($permissions)
            ? array_values(array_filter($permissions, 'is_string'))
            : [];

        return [
            'id' => (int) $user['id'],
            'displayName' => $user['display_name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'permissions' => $safePermissions,
        ];
    }

    public static function requirePermission(PDO $pdo, string $permission): array
    {
        $user = self::currentUser($pdo);

        if ($user === null) {
            self::respond(['message' => 'Authentication required.'], 401);
        }

        if (
            $user['role'] !== 'super_admin'
            && !in_array($permission, $user['permissions'], true)
        ) {
            self::respond(['message' => 'You do not have permission to perform this action.'], 403);
        }

        return $user;
    }

    public static function requireSuperAdmin(PDO $pdo): array
    {
        $user = self::currentUser($pdo);

        if ($user === null) {
            self::respond(['message' => 'Authentication required.'], 401);
        }

        if ($user['role'] !== 'super_admin') {
            self::respond(['message' => 'Super-admin access required.'], 403);
        }

        return $user;
    }

    public static function audit(
        PDO $pdo,
        ?int $actorUserId,
        string $action,
        ?string $subjectType = null,
        ?string $subjectId = null,
        array $metadata = []
    ): void {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';
        $statement = $pdo->prepare(
            'INSERT INTO admin_audit_logs
                (actor_user_id, action, subject_type, subject_id, metadata_json, ip_hash)
             VALUES
                (:actor_user_id, :action, :subject_type, :subject_id, :metadata_json, :ip_hash)'
        );
        $statement->execute([
            'actor_user_id' => $actorUserId,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'metadata_json' => $metadata === []
                ? null
                : json_encode($metadata, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'ip_hash' => $ip === '' ? null : hash('sha256', $ip),
        ]);
    }

    public static function destroySession(): void
    {
        $_SESSION = [];

        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite'] ?? 'Lax',
            ]);
        }

        session_destroy();
    }
}

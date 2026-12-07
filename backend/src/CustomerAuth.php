<?php

final class CustomerAuth
{
    public static function bootstrap(): void
    {
        $configuredOrigins = getenv('CUSTOMER_ALLOWED_ORIGINS')
            ?: (getenv('ADMIN_ALLOWED_ORIGIN') ?: 'http://localhost:5173,http://127.0.0.1:5173');
        $allowedOrigins = array_values(array_filter(array_map('trim', explode(',', $configuredOrigins))));
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('Vary: Origin');

        if ($origin !== '' && !in_array($origin, $allowedOrigins, true)) {
            self::respond(['message' => 'Origin not allowed.'], 403);
        }

        if ($origin !== '') {
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Credentials: true');
        }

        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');

        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }

        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        $sessionPath = getenv('CUSTOMER_SESSION_SAVE_PATH') ?: sys_get_temp_dir();
        if (!is_dir($sessionPath) || !is_writable($sessionPath)) {
            self::respond(['message' => 'Account sessions are temporarily unavailable.'], 503);
        }
        session_save_path($sessionPath);
        session_name('habeshamart_customer');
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
            $data = json_decode(file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            self::respond(['message' => 'Request body must be valid JSON.'], 400);
        }

        if (!is_array($data)) {
            self::respond(['message' => 'Request body must be a JSON object.'], 400);
        }

        return $data;
    }

    public static function csrfToken(): string
    {
        if (!isset($_SESSION['customer_csrf_token'])) {
            $_SESSION['customer_csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['customer_csrf_token'];
    }

    public static function requireCsrf(): void
    {
        $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        $expected = $_SESSION['customer_csrf_token'] ?? '';
        if (!is_string($expected) || $expected === '' || !is_string($provided) || !hash_equals($expected, $provided)) {
            self::respond(['message' => 'Your session expired. Refresh the page and try again.'], 403);
        }
    }

    public static function currentUser(PDO $pdo): ?array
    {
        $id = $_SESSION['customer_id'] ?? null;
        if (!is_int($id) && !ctype_digit((string) $id)) {
            return null;
        }

        $statement = $pdo->prepare(
            'SELECT id, full_name, email, is_active FROM customers WHERE id = :id LIMIT 1'
        );
        $statement->execute(['id' => (int) $id]);
        $user = $statement->fetch();
        if (!$user || (int) $user['is_active'] !== 1) {
            self::destroySession();
            return null;
        }

        return [
            'id' => (int) $user['id'],
            'fullName' => $user['full_name'],
            'email' => $user['email'],
        ];
    }

    public static function establishSession(int $customerId): void
    {
        session_regenerate_id(true);
        $_SESSION['customer_id'] = $customerId;
        $_SESSION['customer_csrf_token'] = bin2hex(random_bytes(32));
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

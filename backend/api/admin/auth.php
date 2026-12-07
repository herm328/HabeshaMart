<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
} catch (Throwable $exception) {
    error_log('Admin authentication database unavailable: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Admin authentication is temporarily unavailable.'], 503);
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'session') {
    $user = AdminAuth::currentUser($pdo);
    AdminAuth::respond([
        'authenticated' => $user !== null,
        'user' => $user,
        'csrfToken' => AdminAuth::csrfToken(),
    ]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    AdminAuth::respond(['message' => 'Method not allowed.'], 405);
}

AdminAuth::requireCsrf();
$body = AdminAuth::readJsonBody();

if (($body['action'] ?? '') === 'logout') {
    $user = AdminAuth::currentUser($pdo);

    if ($user !== null) {
        AdminAuth::audit($pdo, $user['id'], 'admin.logout');
    }

    AdminAuth::destroySession();
    AdminAuth::respond(['success' => true]);
}

if (($body['action'] ?? '') !== 'login') {
    AdminAuth::respond(['message' => 'Unknown authentication action.'], 400);
}

$email = strtolower(trim((string) ($body['email'] ?? '')));
$password = $body['password'] ?? '';

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL)
    || !is_string($password)
    || strlen($password) > 72
) {
    AdminAuth::respond(['message' => 'Enter a valid email address and password.'], 422);
}

$emailHash = hash('sha256', $email);
$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ipHash = hash('sha256', $remoteAddress);

try {
    $attempts = $pdo->prepare(
        'SELECT COUNT(*) FROM admin_login_attempts
         WHERE succeeded = 0
           AND attempted_at >= UTC_TIMESTAMP() - INTERVAL 15 MINUTE
           AND (email_hash = :email_hash OR ip_hash = :ip_hash)'
    );
    $attempts->execute(['email_hash' => $emailHash, 'ip_hash' => $ipHash]);

    if ((int) $attempts->fetchColumn() >= 10) {
        AdminAuth::respond(['message' => 'Too many sign-in attempts. Try again later.'], 429);
    }

    $statement = $pdo->prepare(
        'SELECT id, display_name, email, password_hash, role, permissions_json
         FROM admin_users
         WHERE email_normalized = :email AND is_active = 1
         LIMIT 1'
    );
    $statement->execute(['email' => $email]);
    $user = $statement->fetch();
    $valid = $user && password_verify($password, $user['password_hash']);

    $recordAttempt = $pdo->prepare(
        'INSERT INTO admin_login_attempts (email_hash, ip_hash, succeeded)
         VALUES (:email_hash, :ip_hash, :succeeded)'
    );
    $recordAttempt->execute([
        'email_hash' => $emailHash,
        'ip_hash' => $ipHash,
        'succeeded' => $valid ? 1 : 0,
    ]);

    if (!$valid) {
        AdminAuth::audit(
            $pdo,
            null,
            'admin.login_failed',
            'admin_user',
            $emailHash
        );
        AdminAuth::respond(['message' => 'Invalid email or password.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['admin_user_id'] = (int) $user['id'];
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    $updateLogin = $pdo->prepare(
        'UPDATE admin_users SET last_login_at = UTC_TIMESTAMP() WHERE id = :id'
    );
    $updateLogin->execute(['id' => (int) $user['id']]);
    AdminAuth::audit($pdo, (int) $user['id'], 'admin.login');

    $permissions = json_decode($user['permissions_json'], true);
    AdminAuth::respond([
        'success' => true,
        'user' => [
            'id' => (int) $user['id'],
            'displayName' => $user['display_name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'permissions' => is_array($permissions) ? $permissions : [],
        ],
        'csrfToken' => $_SESSION['csrf_token'],
    ]);
} catch (Throwable $exception) {
    error_log('Admin login failed due to a server error: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Admin sign-in is temporarily unavailable.'], 503);
}

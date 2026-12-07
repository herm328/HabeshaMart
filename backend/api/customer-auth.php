<?php

require_once __DIR__ . '/../src/CustomerAuth.php';
CustomerAuth::bootstrap();

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'csrf') {
    CustomerAuth::respond(['csrfToken' => CustomerAuth::csrfToken()]);
}

try {
    require __DIR__ . '/../config/database.php';
} catch (Throwable $exception) {
    error_log('Customer service database unavailable: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'Account service is temporarily unavailable.'], 503);
}

if ($method === 'GET' && $action === 'session') {
    $user = CustomerAuth::currentUser($pdo);
    CustomerAuth::respond([
        'authenticated' => $user !== null,
        'user' => $user,
        'csrfToken' => CustomerAuth::csrfToken(),
    ]);
}

if ($method !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    CustomerAuth::respond(['message' => 'Method not allowed.'], 405);
}

CustomerAuth::requireCsrf();
$body = CustomerAuth::readJsonBody();
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$ipHash = hash('sha256', $ip);
$email = strtolower(trim((string) ($body['email'] ?? '')));
$emailHash = hash('sha256', $email);

try {
    if ($action === 'logout') {
        CustomerAuth::destroySession();
        CustomerAuth::respond(['success' => true]);
    }

    if (!in_array($action, ['register', 'login'], true)) {
        CustomerAuth::respond(['message' => 'Unknown account action.'], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
        CustomerAuth::respond(['message' => 'Enter a valid email address.'], 422);
    }

    $attempts = $pdo->prepare(
        'SELECT COUNT(*) FROM customer_auth_attempts
         WHERE attempted_at >= UTC_TIMESTAMP() - INTERVAL 15 MINUTE
           AND (email_hash = :email_hash OR ip_hash = :ip_hash)'
    );
    $attempts->execute(['email_hash' => $emailHash, 'ip_hash' => $ipHash]);
    if ((int) $attempts->fetchColumn() >= 10) {
        CustomerAuth::respond(['message' => 'Too many account attempts. Wait 15 minutes and try again.'], 429);
    }
    $recordAttempt = $pdo->prepare(
        'INSERT INTO customer_auth_attempts (email_hash, ip_hash, succeeded)
         VALUES (:email_hash, :ip_hash, 0)'
    );
    $recordAttempt->execute(['email_hash' => $emailHash, 'ip_hash' => $ipHash]);
    $attemptId = (int) $pdo->lastInsertId();

    if ($action === 'register') {
        $name = trim((string) ($body['fullName'] ?? ''));
        $password = $body['password'] ?? null;
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || !is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
            CustomerAuth::respond(['message' => 'Use a name of 2–120 characters and a password of 12–72 bytes.'], 422);
        }

        $statement = $pdo->prepare(
            'INSERT INTO customers (full_name, email, email_normalized, password_hash)
             VALUES (:full_name, :email, :email_normalized, :password_hash)'
        );
        try {
            $statement->execute([
                'full_name' => $name,
                'email' => $email,
                'email_normalized' => $email,
                'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            ]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23000') {
                CustomerAuth::respond(['message' => 'An account with this email already exists. Sign in instead.'], 409);
            }
            throw $exception;
        }

        $customerId = (int) $pdo->lastInsertId();
        $pdo->prepare('UPDATE customer_auth_attempts SET succeeded = 1 WHERE id = :id')
            ->execute(['id' => $attemptId]);
        CustomerAuth::establishSession($customerId);
        CustomerAuth::respond([
            'success' => true,
            'user' => ['id' => $customerId, 'fullName' => $name, 'email' => $email],
            'csrfToken' => CustomerAuth::csrfToken(),
        ], 201);
    }

    $password = $body['password'] ?? null;
    if (!is_string($password) || strlen($password) > 72) {
        CustomerAuth::respond(['message' => 'Enter a valid email address and password.'], 422);
    }

    $statement = $pdo->prepare(
        'SELECT id, full_name, email, password_hash FROM customers
         WHERE email_normalized = :email AND is_active = 1 LIMIT 1'
    );
    $statement->execute(['email' => $email]);
    $customer = $statement->fetch();
    $valid = $customer && password_verify($password, $customer['password_hash']);

    if ($valid) {
        $pdo->prepare('UPDATE customer_auth_attempts SET succeeded = 1 WHERE id = :id')
            ->execute(['id' => $attemptId]);
    }

    if (!$valid) {
        CustomerAuth::respond(['message' => 'Email or password is incorrect.'], 401);
    }

    $customerId = (int) $customer['id'];
    $pdo->prepare('UPDATE customers SET last_login_at = UTC_TIMESTAMP() WHERE id = :id')
        ->execute(['id' => $customerId]);
    CustomerAuth::establishSession($customerId);
    CustomerAuth::respond([
        'success' => true,
        'user' => ['id' => $customerId, 'fullName' => $customer['full_name'], 'email' => $customer['email']],
        'csrfToken' => CustomerAuth::csrfToken(),
    ]);
} catch (Throwable $exception) {
    error_log('Customer account request failed: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'Account request could not be completed. Try again later.'], 503);
}

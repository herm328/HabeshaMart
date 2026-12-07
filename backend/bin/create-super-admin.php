<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$email = strtolower(trim(getenv('SUPER_ADMIN_EMAIL') ?: ''));
$password = getenv('SUPER_ADMIN_PASSWORD') ?: '';
$displayName = trim(getenv('SUPER_ADMIN_NAME') ?: 'Platform Owner');

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL)
    || strlen($password) < 16
    || strlen($password) > 72
) {
    fwrite(
        STDERR,
        "Set SUPER_ADMIN_EMAIL and a SUPER_ADMIN_PASSWORD of 16-72 bytes, then rerun this CLI script.\n"
    );
    exit(1);
}

try {
    require __DIR__ . '/../config/database.php';

    $bootstrapLock = $pdo->prepare('SELECT GET_LOCK(:lock_name, 10)');
    $bootstrapLock->execute(['lock_name' => 'enterprise_admin_super_admin_bootstrap']);

    if ((int) $bootstrapLock->fetchColumn() !== 1) {
        throw new RuntimeException('Could not acquire the super-admin bootstrap lock.');
    }

    $existing = $pdo->query(
        "SELECT id FROM admin_users WHERE role = 'super_admin' LIMIT 1"
    )->fetchColumn();

    if ($existing !== false) {
        fwrite(STDERR, "A super-admin account already exists; bootstrap cannot create another.\n");
        exit(1);
    }

    $pdo->beginTransaction();
    $statement = $pdo->prepare(
        "INSERT INTO admin_users
            (display_name, email, email_normalized, password_hash, role, permissions_json)
         VALUES
            (:display_name, :email, :email_normalized, :password_hash, 'super_admin', '[]')"
    );
    $statement->execute([
        'display_name' => $displayName === '' ? 'Platform Owner' : $displayName,
        'email' => $email,
        'email_normalized' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);

    $superAdminId = (int) $pdo->lastInsertId();
    $setting = $pdo->prepare(
        "INSERT INTO platform_settings (setting_key, setting_value, updated_by)
         VALUES ('default_commission_percent', '10.00', :updated_by)
         ON DUPLICATE KEY UPDATE setting_value = setting_value"
    );
    $setting->execute(['updated_by' => $superAdminId]);

    $audit = $pdo->prepare(
        "INSERT INTO admin_audit_logs (actor_user_id, action, subject_type, subject_id)
         VALUES (:actor, 'admin.super_admin_bootstrapped', 'admin_user', :subject)"
    );
    $audit->execute([
        'actor' => $superAdminId,
        'subject' => (string) $superAdminId,
    ]);
    $pdo->commit();

    fwrite(STDOUT, "Super-admin account created for $email.\n");
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Super-admin bootstrap failed: ' . $exception->getMessage());
    fwrite(STDERR, "Could not create the super-admin account. Check server logs and database setup.\n");
    exit(1);
} finally {
    putenv('SUPER_ADMIN_PASSWORD');
}

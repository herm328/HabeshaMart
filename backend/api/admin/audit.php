<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    AdminAuth::requireSuperAdmin($pdo);

    $limit = 50;
    $page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT);
    $page = $page === false ? 1 : max(1, min($page, 100000));
    $offset = ($page - 1) * $limit;

    $count = (int) $pdo->query('SELECT COUNT(*) FROM admin_audit_logs')->fetchColumn();
    $statement = $pdo->prepare(
        'SELECT l.id, l.action, l.subject_type, l.subject_id, l.metadata_json,
                l.created_at, u.display_name AS actor_name, u.email AS actor_email
         FROM admin_audit_logs l
         LEFT JOIN admin_users u ON u.id = l.actor_user_id
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT :limit OFFSET :offset'
    );
    $statement->bindValue('limit', $limit, PDO::PARAM_INT);
    $statement->bindValue('offset', $offset, PDO::PARAM_INT);
    $statement->execute();
    $events = $statement->fetchAll();

    foreach ($events as &$event) {
        $event['id'] = (int) $event['id'];
        $event['metadata'] = $event['metadata_json'] === null
            ? null
            : json_decode($event['metadata_json'], true);
        unset($event['metadata_json']);
    }
    unset($event);

    AdminAuth::respond([
        'events' => $events,
        'page' => $page,
        'pageSize' => $limit,
        'total' => $count,
    ]);
} catch (Throwable $exception) {
    error_log('Admin audit request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load the audit log.'], 503);
}

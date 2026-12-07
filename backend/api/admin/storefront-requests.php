<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
} catch (Throwable $exception) {
    error_log('Storefront request administration database unavailable: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Storefront request administration is temporarily unavailable.'], 503);
}

$admin = AdminAuth::requireSuperAdmin($pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    try {
        $bookings = $pdo->query(
            "SELECT id, full_name, email, appointment_at, status, created_at
             FROM booking_requests ORDER BY created_at DESC LIMIT 200"
        )->fetchAll();
        $reviews = $pdo->query(
            "SELECT r.id, c.full_name, c.email, r.rating, r.comment, r.created_at
             FROM customer_reviews r JOIN customers c ON c.id = r.customer_id
             WHERE r.status = 'pending' ORDER BY r.created_at ASC LIMIT 200"
        )->fetchAll();
        AdminAuth::respond([
            'bookings' => array_map(static fn (array $row): array => [
                'id' => (int) $row['id'],
                'fullName' => $row['full_name'],
                'email' => $row['email'],
                'appointmentAt' => gmdate(DATE_ATOM, strtotime($row['appointment_at'] . ' UTC')),
                'status' => $row['status'],
                'createdAt' => gmdate(DATE_ATOM, strtotime($row['created_at'] . ' UTC')),
            ], $bookings),
            'reviews' => array_map(static fn (array $row): array => [
                'id' => (int) $row['id'],
                'fullName' => $row['full_name'],
                'email' => $row['email'],
                'rating' => (int) $row['rating'],
                'comment' => $row['comment'],
                'createdAt' => gmdate(DATE_ATOM, strtotime($row['created_at'] . ' UTC')),
            ], $reviews),
        ]);
    } catch (Throwable $exception) {
        error_log('Could not load storefront requests: ' . $exception->getMessage());
        AdminAuth::respond(['message' => 'Storefront requests could not be loaded.'], 503);
    }
}

if ($method !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    AdminAuth::respond(['message' => 'Method not allowed.'], 405);
}

AdminAuth::requireCsrf();
$body = AdminAuth::readJsonBody();
$id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$status = $body['status'] ?? '';
$resource = $body['resource'] ?? '';
if ($id === false || !is_string($status)) {
    AdminAuth::respond(['message' => 'A valid request and status are required.'], 422);
}

try {
    if ($resource === 'booking' && in_array($status, ['contacted', 'closed'], true)) {
        $statement = $pdo->prepare('UPDATE booking_requests SET status = :status WHERE id = :id');
        $statement->execute(['status' => $status, 'id' => $id]);
        if ($statement->rowCount() === 0) {
            AdminAuth::respond(['message' => 'Booking request not found or already updated.'], 404);
        }
        AdminAuth::audit($pdo, $admin['id'], 'storefront.booking_status', 'booking_request', (string) $id, ['status' => $status]);
        AdminAuth::respond(['success' => true]);
    }

    if ($resource === 'review' && in_array($status, ['approved', 'rejected'], true)) {
        $statement = $pdo->prepare(
            'UPDATE customer_reviews SET status = :status, moderated_at = UTC_TIMESTAMP(), moderated_by = :admin_id
             WHERE id = :id AND status = \'pending\''
        );
        $statement->execute(['status' => $status, 'admin_id' => $admin['id'], 'id' => $id]);
        if ($statement->rowCount() === 0) {
            AdminAuth::respond(['message' => 'Pending review not found or already moderated.'], 404);
        }
        AdminAuth::audit($pdo, $admin['id'], 'storefront.review_moderated', 'customer_review', (string) $id, ['status' => $status]);
        AdminAuth::respond(['success' => true]);
    }

    AdminAuth::respond(['message' => 'Invalid request status.'], 422);
} catch (Throwable $exception) {
    error_log('Could not update storefront request: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'The request could not be updated.'], 503);
}

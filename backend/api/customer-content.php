<?php

require_once __DIR__ . '/../src/CustomerAuth.php';
CustomerAuth::bootstrap();

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$resource = $_GET['resource'] ?? '';

try {
    require __DIR__ . '/../config/database.php';
} catch (Throwable $exception) {
    error_log('Customer content database unavailable: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'Store services are temporarily unavailable.'], 503);
}

if ($method === 'GET' && $resource === 'reviews') {
    try {
        $statement = $pdo->query(
            "SELECT r.id, c.full_name, r.rating, r.comment, r.created_at
             FROM customer_reviews r
             JOIN customers c ON c.id = r.customer_id
             WHERE r.status = 'approved'
             ORDER BY r.created_at DESC
             LIMIT 100"
        );
        $reviews = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'fullName' => $row['full_name'],
            'rating' => (int) $row['rating'],
            'comment' => $row['comment'],
            'createdAt' => gmdate(DATE_ATOM, strtotime($row['created_at'] . ' UTC')),
        ], $statement->fetchAll());
        CustomerAuth::respond(['reviews' => $reviews]);
    } catch (Throwable $exception) {
        error_log('Could not load public reviews: ' . $exception->getMessage());
        CustomerAuth::respond(['message' => 'Customer reviews are temporarily unavailable.'], 503);
    }
}

if ($method !== 'POST' || !in_array($resource, ['booking', 'review'], true)) {
    header('Allow: GET, POST, OPTIONS');
    CustomerAuth::respond(['message' => 'Method or resource not found.'], 404);
}

CustomerAuth::requireCsrf();
$body = CustomerAuth::readJsonBody();
$ipHash = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');

try {
    if ($resource === 'booking') {
        $name = trim((string) ($body['fullName'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $date = (string) ($body['date'] ?? '');
        $time = (string) ($body['time'] ?? '');
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
            CustomerAuth::respond(['message' => 'Enter a valid name and email address.'], 422);
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !preg_match('/^(?:09|1[0-6]):00$/', $time)) {
            CustomerAuth::respond(['message' => 'Choose a valid appointment date and available time.'], 422);
        }

        $timezone = new DateTimeZone(getenv('BUSINESS_TIMEZONE') ?: 'Africa/Addis_Ababa');
        $appointment = DateTimeImmutable::createFromFormat('!Y-m-d H:i', "$date $time", $timezone);
        $dateErrors = DateTimeImmutable::getLastErrors();
        if (!$appointment || ($dateErrors !== false && ($dateErrors['warning_count'] > 0 || $dateErrors['error_count'] > 0)) || $appointment <= new DateTimeImmutable('now', $timezone)) {
            CustomerAuth::respond(['message' => 'Choose a future appointment date.'], 422);
        }

        $limit = $pdo->prepare(
            'SELECT COUNT(*) FROM booking_requests
             WHERE ip_hash = :ip_hash AND created_at >= UTC_TIMESTAMP() - INTERVAL 1 HOUR'
        );
        $limit->execute(['ip_hash' => $ipHash]);
        if ((int) $limit->fetchColumn() >= 5) {
            CustomerAuth::respond(['message' => 'Too many booking requests. Try again later.'], 429);
        }

        $statement = $pdo->prepare(
            'INSERT INTO booking_requests (full_name, email, appointment_at, ip_hash)
             VALUES (:full_name, :email, :appointment_at, :ip_hash)'
        );
        $statement->execute([
            'full_name' => $name,
            'email' => $email,
            'appointment_at' => $appointment->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s'),
            'ip_hash' => $ipHash,
        ]);
        $id = (int) $pdo->lastInsertId();
        CustomerAuth::respond([
            'success' => true,
            'reference' => 'HB-' . str_pad((string) $id, 6, '0', STR_PAD_LEFT),
            'message' => 'Request received; the store team must confirm the appointment.',
        ], 201);
    }

    $customer = CustomerAuth::currentUser($pdo);
    if ($customer === null) {
        CustomerAuth::respond(['message' => 'Sign in before submitting a review.'], 401);
    }
    $rating = $body['rating'] ?? null;
    $comment = trim((string) ($body['comment'] ?? ''));
    if (!is_int($rating) || $rating < 1 || $rating > 5 || mb_strlen($comment) < 8 || mb_strlen($comment) > 2000) {
        CustomerAuth::respond(['message' => 'Choose 1–5 stars and write a review of 8–2,000 characters.'], 422);
    }
    $statement = $pdo->prepare(
        'INSERT INTO customer_reviews (customer_id, rating, comment)
         VALUES (:customer_id, :rating, :comment)'
    );
    try {
        $statement->execute(['customer_id' => $customer['id'], 'rating' => $rating, 'comment' => $comment]);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            CustomerAuth::respond(['message' => 'A review is already waiting for this account.'], 409);
        }
        throw $exception;
    }
    CustomerAuth::respond(['success' => true, 'status' => 'pending'], 201);
} catch (Throwable $exception) {
    error_log('Customer content request failed: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'The store could not save your request. Try again later.'], 503);
}

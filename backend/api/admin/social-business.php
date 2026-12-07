<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $pages = $pdo->query(
            'SELECT id, platform_page_id, business_name, page_handle, status,
                    review_note, created_at, reviewed_at
             FROM social_business_pages
             ORDER BY created_at DESC, id DESC'
        )->fetchAll();

        foreach ($pages as &$page) {
            $page['id'] = (int) $page['id'];
        }
        unset($page);

        AdminAuth::respond(['pages' => $pages]);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();

    if ($method === 'POST') {
        $pageIdValue = $body['platformPageId'] ?? null;
        $businessNameValue = $body['businessName'] ?? null;
        $handleValue = $body['pageHandle'] ?? '';

        if (
            !is_string($pageIdValue)
            || !is_string($businessNameValue)
            || !is_string($handleValue)
        ) {
            AdminAuth::respond(['message' => 'Provide a valid platform page ID and business name.'], 422);
        }

        $pageId = trim($pageIdValue);
        $businessName = trim($businessNameValue);
        $handle = trim($handleValue);

        if (
            $pageId === ''
            || strlen($pageId) > 120
            || $businessName === ''
            || strlen($businessName) > 180
            || strlen($handle) > 120
        ) {
            AdminAuth::respond(['message' => 'Provide a valid platform page ID and business name.'], 422);
        }

        $statement = $pdo->prepare(
            'INSERT INTO social_business_pages (platform_page_id, business_name, page_handle)
             VALUES (:page_id, :business_name, :page_handle)'
        );
        $pdo->beginTransaction();
        try {
            $statement->execute([
                'page_id' => $pageId,
                'business_name' => $businessName,
                'page_handle' => $handle === '' ? null : $handle,
            ]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23000') {
                $pdo->rollBack();
                AdminAuth::respond(['message' => 'That platform page is already in the review list.'], 409);
            }
            throw $exception;
        }

        $id = (int) $pdo->lastInsertId();
        AdminAuth::audit($pdo, $actor['id'], 'admin.social_business_page_added', 'social_business_page', (string) $id);
        $pdo->commit();
        AdminAuth::respond(['success' => true, 'id' => $id], 201);
    }

    if ($method === 'PATCH') {
        $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);
        $status = $body['status'] ?? null;
        $noteValue = $body['note'] ?? null;

        if (
            !$id
            || !in_array($status, ['pending', 'verified', 'rejected'], true)
            || !is_string($noteValue)
            || strlen(trim($noteValue)) < 10
            || strlen($noteValue) > 2000
        ) {
            AdminAuth::respond([
                'message' => 'Provide a page, valid verification status, and review note of at least 10 characters.',
            ], 422);
        }
        $note = trim($noteValue);

        $pdo->beginTransaction();
        $update = $pdo->prepare(
            'UPDATE social_business_pages
             SET status = :status, review_note = :review_note,
                 reviewed_by = :reviewed_by, reviewed_at = UTC_TIMESTAMP()
             WHERE id = :id'
        );
        $update->execute([
            'status' => $status,
            'review_note' => $note,
            'reviewed_by' => $actor['id'],
            'id' => (int) $id,
        ]);

        if ($update->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT id FROM social_business_pages WHERE id = :id');
            $exists->execute(['id' => (int) $id]);
            if (!$exists->fetchColumn()) {
                $pdo->rollBack();
                AdminAuth::respond(['message' => 'Business page not found.'], 404);
            }
        }

        AdminAuth::audit(
            $pdo,
            $actor['id'],
            'admin.social_business_page_' . $status,
            'social_business_page',
            (string) $id
        );
        $pdo->commit();
        AdminAuth::respond(['success' => true]);
    }

    header('Allow: GET, POST, PATCH, OPTIONS');
    AdminAuth::respond(['message' => 'Method not allowed.'], 405);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Social business page request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update business pages.'], 503);
}

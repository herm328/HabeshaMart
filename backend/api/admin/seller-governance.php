<?php

require_once __DIR__ . '/../../src/AdminAuth.php';
AdminAuth::bootstrap();

try {
    require __DIR__ . '/../../config/database.php';
    $actor = AdminAuth::requireSuperAdmin($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? '';

    if ($method === 'GET') {
        $kycCases = $pdo->query(
            'SELECT id, seller_reference, business_name, country_code,
                    registration_document_ref, tax_document_ref, status,
                    submitted_at, reviewed_at, review_note
             FROM seller_kyc_reviews
             ORDER BY submitted_at DESC, id DESC
             LIMIT 200'
        )->fetchAll();

        foreach ($kycCases as &$case) {
            $case['id'] = (int) $case['id'];
            $case['has_registration_document'] = $case['registration_document_ref'] !== null;
            $case['has_tax_document'] = $case['tax_document_ref'] !== null;
            unset($case['registration_document_ref'], $case['tax_document_ref']);
        }
        unset($case);

        $disputes = $pdo->query(
            'SELECT id, order_reference, buyer_reference, seller_reference,
                    dispute_summary, disputed_amount, currency, status,
                    resolution, resolution_amount, resolution_note,
                    created_at, resolved_at
             FROM marketplace_disputes
             ORDER BY created_at DESC, id DESC
             LIMIT 200'
        )->fetchAll();

        foreach ($disputes as &$dispute) {
            $dispute['id'] = (int) $dispute['id'];
            $dispute['disputed_amount'] = (float) $dispute['disputed_amount'];
            $dispute['resolution_amount'] = $dispute['resolution_amount'] === null
                ? null
                : (float) $dispute['resolution_amount'];
        }
        unset($dispute);

        AdminAuth::respond(['kycCases' => $kycCases, 'disputes' => $disputes]);
    }

    if ($method !== 'PATCH') {
        header('Allow: GET, PATCH, OPTIONS');
        AdminAuth::respond(['message' => 'Method not allowed.'], 405);
    }

    AdminAuth::requireCsrf();
    $body = AdminAuth::readJsonBody();
    $kind = $body['kind'] ?? null;
    $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);
    $noteValue = $body['note'] ?? null;

    if (
        !$id
        || !in_array($kind, ['kyc', 'dispute'], true)
        || !is_string($noteValue)
        || strlen(trim($noteValue)) < 10
        || strlen($noteValue) > 4000
    ) {
        AdminAuth::respond([
            'message' => 'Provide a valid case, case type, and review note of at least 10 characters.',
        ], 422);
    }
    $note = trim($noteValue);

    if ($kind === 'kyc') {
        $decision = $body['decision'] ?? null;
        if (!in_array($decision, ['approved', 'rejected'], true)) {
            AdminAuth::respond(['message' => 'KYC decision must be approved or rejected.'], 422);
        }

        $pdo->beginTransaction();
        $caseStatement = $pdo->prepare(
            "SELECT registration_document_ref, tax_document_ref
             FROM seller_kyc_reviews WHERE id = :id AND status = 'pending'
             LIMIT 1 FOR UPDATE"
        );
        $caseStatement->execute(['id' => (int) $id]);
        $case = $caseStatement->fetch();

        if (!$case) {
            $pdo->rollBack();
            AdminAuth::respond(['message' => 'Pending KYC case not found.'], 404);
        }

        if (
            $decision === 'approved'
            && ($case['registration_document_ref'] === null || $case['tax_document_ref'] === null)
        ) {
            $pdo->rollBack();
            AdminAuth::respond([
                'message' => 'A business registration and tax certificate reference are required before approval.',
            ], 422);
        }

        $update = $pdo->prepare(
            'UPDATE seller_kyc_reviews
             SET status = :status, reviewed_by = :reviewed_by,
                 reviewed_at = UTC_TIMESTAMP(), review_note = :review_note
             WHERE id = :id AND status = \'pending\''
        );
        $update->execute([
            'status' => $decision,
            'reviewed_by' => $actor['id'],
            'review_note' => $note,
            'id' => (int) $id,
        ]);
        if ($update->rowCount() !== 1) {
            $pdo->rollBack();
            AdminAuth::respond(['message' => 'KYC case was already reviewed by another admin.'], 409);
        }
        AdminAuth::audit(
            $pdo,
            $actor['id'],
            'admin.seller_kyc_' . $decision,
            'seller_kyc_review',
            (string) $id
        );
        $pdo->commit();
        AdminAuth::respond(['success' => true]);
    }

    $resolution = $body['resolution'] ?? null;
    $resolutionAmount = filter_var(
        $body['resolutionAmount'] ?? null,
        FILTER_VALIDATE_FLOAT
    );
    if (
        !in_array($resolution, ['refund_approved', 'partial_refund', 'refund_denied'], true)
        || $resolutionAmount === false
    ) {
        AdminAuth::respond(['message' => 'Provide a valid dispute resolution and amount.'], 422);
    }

    $pdo->beginTransaction();
    $disputeStatement = $pdo->prepare(
        "SELECT disputed_amount FROM marketplace_disputes
         WHERE id = :id AND status = 'open' LIMIT 1 FOR UPDATE"
    );
    $disputeStatement->execute(['id' => (int) $id]);
    $disputedAmount = $disputeStatement->fetchColumn();

    if ($disputedAmount === false) {
        $pdo->rollBack();
        AdminAuth::respond(['message' => 'Open dispute not found.'], 404);
    }

    $disputedAmount = (float) $disputedAmount;
    $validResolutionAmount = match ($resolution) {
        'refund_approved' => abs($resolutionAmount - $disputedAmount) < 0.005,
        'partial_refund' => $resolutionAmount > 0 && $resolutionAmount < $disputedAmount,
        'refund_denied' => $resolutionAmount == 0.0,
    };

    if (!$validResolutionAmount) {
        $pdo->rollBack();
        AdminAuth::respond([
            'message' => 'Resolution amount must match the selected refund decision and not exceed the dispute.',
        ], 422);
    }

    $update = $pdo->prepare(
        "UPDATE marketplace_disputes
         SET status = 'resolved', resolution = :resolution,
             resolution_amount = :resolution_amount, resolution_note = :resolution_note,
             resolved_by = :resolved_by, resolved_at = UTC_TIMESTAMP()
         WHERE id = :id AND status = 'open'"
    );
    $update->execute([
        'resolution' => $resolution,
        'resolution_amount' => number_format($resolutionAmount, 2, '.', ''),
        'resolution_note' => $note,
        'resolved_by' => $actor['id'],
        'id' => (int) $id,
    ]);
    if ($update->rowCount() !== 1) {
        $pdo->rollBack();
        AdminAuth::respond(['message' => 'Dispute was already resolved by another admin.'], 409);
    }
    AdminAuth::audit(
        $pdo,
        $actor['id'],
        'admin.dispute_resolved',
        'marketplace_dispute',
        (string) $id,
        [
            'resolution' => $resolution,
            'resolutionAmount' => number_format($resolutionAmount, 2, '.', ''),
        ]
    );

    $pdo->commit();
    AdminAuth::respond([
        'success' => true,
        'message' => 'Resolution recorded only; no payment was issued.',
    ]);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Seller governance request failed: ' . $exception->getMessage());
    AdminAuth::respond(['message' => 'Could not load or update seller reviews.'], 503);
}

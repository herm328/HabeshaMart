<?php

header('Content-Type: application/json; charset=utf-8');

try {
    require __DIR__ . '/../config/database.php';
    $pdo->query('SELECT 1')->fetchColumn();

    http_response_code(200);
    echo json_encode([
        'status' => 'ok',
        'checkedAt' => gmdate(DATE_ATOM),
    ], JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
} catch (Throwable $exception) {
    error_log('Health check failed: ' . $exception->getMessage());
    http_response_code(503);
    echo json_encode([
        'status' => 'unavailable',
        'message' => 'The API or database is unavailable.',
        'checkedAt' => gmdate(DATE_ATOM),
    ], JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

<?php

header("Content-Type: application/json");

require_once __DIR__ . "/config/database.php";

try {
    $database = new Database();
    $connection = $database->connect();

    $response = [
        "success" => true,
        "message" => "Enterprise Portal API is running!",
        "database" => "connected"
    ];

    http_response_code(200);

} catch (Throwable $error) {
    $response = [
        "success" => false,
        "message" => "Enterprise Portal API is running, but database connection failed.",
        "database" => "disconnected"
    ];

    http_response_code(500);
}

echo json_encode($response, JSON_PRETTY_PRINT);

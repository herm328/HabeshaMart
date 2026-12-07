<?php

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store");

try {
    require_once __DIR__ . "/../config/database.php";

    $id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);
    $category = trim((string)($_GET["category"] ?? ""));
    $query = trim((string)($_GET["query"] ?? ""));
    $where = [];
    $params = [];

    if (isset($_GET["id"])) {
        if ($id === false || $id === null || $id < 1) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid product id."]);
            exit;
        }
        $where[] = "id = :id";
        $params["id"] = $id;
    }
    if ($category !== "") {
        $where[] = "category = :category";
        $params["category"] = $category;
    }
    if ($query !== "") {
        $where[] = "(name LIKE :name_query OR category LIKE :category_query OR description LIKE :description_query)";
        $search = "%" . str_replace(["%", "_"], ["\\%", "\\_"], $query) . "%";
        $params["name_query"] = $search;
        $params["category_query"] = $search;
        $params["description_query"] = $search;
    }

    $sql = "SELECT id, name, category, description, price, discount, stock, image_url, color, sizes
            FROM products";
    if ($where) $sql .= " WHERE " . implode(" AND ", $where);
    $sql .= " ORDER BY created_at DESC, id DESC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $catalogImageFixes = [
        "dress-1.jpg" => "/images/73582.jpg",
        "kitchen-set.jpg" => "/image%205/photo_2026-11-25_15-02-45.jpg",
        "headphones.jpg" => "/catalog-electronics.svg",
        "dining-table.jpg" => "/catalog-furniture.svg",
        "skincare.jpg" => "/p1/photo_2026-11-30_14-17-19.jpg",
        "vase.jpg" => "/catalog-home.svg",
        "yoga-mat.jpg" => "/p/photo_2026-11-30_14-18-22.jpg",
    ];

    foreach ($products as &$product) {
        $product["id"] = (int)$product["id"];
        $product["price"] = (float)$product["price"];
        $product["discount"] = min(100, max(0, (float)$product["discount"]));
        $product["stock"] = (int)$product["stock"];
        $product["currency"] = "ETB";
        $imageName = basename((string)($product["image_url"] ?? ""));
        if (isset($catalogImageFixes[$imageName])) {
            $product["image_url"] = $catalogImageFixes[$imageName];
        }
    }
    unset($product);

    echo json_encode(["success" => true, "count" => count($products), "products" => $products]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Could not retrieve products."]);
}

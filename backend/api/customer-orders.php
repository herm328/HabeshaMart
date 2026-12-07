<?php

require_once __DIR__ . '/../src/CustomerAuth.php';
CustomerAuth::bootstrap();

try {
    require __DIR__ . '/../config/database.php';
} catch (Throwable $exception) {
    error_log('Customer order database unavailable: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'Order service is temporarily unavailable.'], 503);
}

$customer = CustomerAuth::currentUser($pdo);
if ($customer === null) {
    CustomerAuth::respond(['message' => 'Sign in to view or submit orders.'], 401);
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    try {
        $ordersStatement = $pdo->prepare(
            'SELECT id, order_number, destination_country, delivery_address,
                    subtotal_etb, delivery_fee_etb, total_etb, status,
                    payment_status, created_at
             FROM customer_orders WHERE customer_id = :customer_id
             ORDER BY created_at DESC, id DESC LIMIT 100'
        );
        $ordersStatement->execute(['customer_id' => $customer['id']]);
        $orders = $ordersStatement->fetchAll();
        if ($orders) {
            $ids = array_column($orders, 'id');
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $itemsStatement = $pdo->prepare(
                "SELECT order_id, product_id, product_name, unit_price_etb, quantity, line_total_etb
                 FROM customer_order_items WHERE order_id IN ($placeholders) ORDER BY id"
            );
            $itemsStatement->execute($ids);
            $itemsByOrder = [];
            foreach ($itemsStatement->fetchAll() as $item) {
                $itemsByOrder[(int) $item['order_id']][] = [
                    'productId' => (int) $item['product_id'],
                    'name' => $item['product_name'],
                    'unitPriceEtb' => (float) $item['unit_price_etb'],
                    'quantity' => (int) $item['quantity'],
                    'lineTotalEtb' => (float) $item['line_total_etb'],
                ];
            }
            foreach ($orders as &$order) {
                $orderId = (int) $order['id'];
                $order = [
                    'id' => $orderId,
                    'orderNumber' => $order['order_number'],
                    'destinationCountry' => $order['destination_country'],
                    'deliveryAddress' => $order['delivery_address'],
                    'subtotalEtb' => (float) $order['subtotal_etb'],
                    'deliveryFeeEtb' => $order['delivery_fee_etb'] === null ? null : (float) $order['delivery_fee_etb'],
                    'totalEtb' => $order['total_etb'] === null ? null : (float) $order['total_etb'],
                    'status' => $order['status'],
                    'paymentStatus' => $order['payment_status'],
                    'createdAt' => gmdate(DATE_ATOM, strtotime($order['created_at'] . ' UTC')),
                    'items' => $itemsByOrder[$orderId] ?? [],
                ];
            }
            unset($order);
        }
        CustomerAuth::respond(['orders' => $orders]);
    } catch (Throwable $exception) {
        error_log('Could not load customer orders: ' . $exception->getMessage());
        CustomerAuth::respond(['message' => 'Order history is temporarily unavailable.'], 503);
    }
}

if ($method !== 'POST') {
    header('Allow: GET, POST, OPTIONS');
    CustomerAuth::respond(['message' => 'Method not allowed.'], 405);
}

CustomerAuth::requireCsrf();
$body = CustomerAuth::readJsonBody();
$items = $body['items'] ?? null;
$phone = trim((string) ($body['phone'] ?? ''));
$country = strtoupper(trim((string) ($body['countryCode'] ?? '')));
$address = trim((string) ($body['address'] ?? ''));
$latitude = $body['latitude'] ?? null;
$longitude = $body['longitude'] ?? null;
$notes = trim((string) ($body['notes'] ?? ''));

if (!is_array($items) || count($items) < 1 || count($items) > 30) {
    CustomerAuth::respond(['message' => 'Your order must contain between 1 and 30 products.'], 422);
}
if (strlen($phone) < 7 || strlen($phone) > 40 || !preg_match('/^[A-Z]{2}$/', $country)
    || mb_strlen($address) < 5 || mb_strlen($address) > 500
    || !is_numeric($latitude) || (float) $latitude < -90 || (float) $latitude > 90
    || !is_numeric($longitude) || (float) $longitude < -180 || (float) $longitude > 180
    || mb_strlen($notes) > 1000) {
    CustomerAuth::respond(['message' => 'Enter a valid phone number and delivery location.'], 422);
}

$quantities = [];
foreach ($items as $item) {
    $productId = filter_var($item['productId'] ?? null, FILTER_VALIDATE_INT);
    $quantity = filter_var($item['quantity'] ?? null, FILTER_VALIDATE_INT);
    if ($productId === false || $productId < 1 || $quantity === false || $quantity < 1 || $quantity > 50) {
        CustomerAuth::respond(['message' => 'One or more order quantities are invalid.'], 422);
    }
    $quantities[$productId] = ($quantities[$productId] ?? 0) + $quantity;
    if ($quantities[$productId] > 50) {
        CustomerAuth::respond(['message' => 'A product quantity cannot exceed 50.'], 422);
    }
}

try {
    $pdo->beginTransaction();
    $ids = array_keys($quantities);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $productsStatement = $pdo->prepare(
        "SELECT id, name, price, discount, stock FROM products WHERE id IN ($placeholders) FOR UPDATE"
    );
    $productsStatement->execute($ids);
    $productsById = [];
    foreach ($productsStatement->fetchAll() as $product) {
        $productsById[(int) $product['id']] = $product;
    }
    if (count($productsById) !== count($quantities)) {
        $pdo->rollBack();
        CustomerAuth::respond(['message' => 'A product is no longer in the live catalog. Refresh your cart and try again.'], 409);
    }

    $subtotal = 0.0;
    $orderItems = [];
    foreach ($quantities as $productId => $quantity) {
        $product = $productsById[$productId];
        if ((int) $product['stock'] < $quantity) {
            $pdo->rollBack();
            CustomerAuth::respond(['message' => $product['name'] . ' does not have enough stock for this quantity.'], 409);
        }
        $unitPrice = round((float) $product['price'] * (1 - min(100, max(0, (float) $product['discount'])) / 100), 2);
        $lineTotal = round($unitPrice * $quantity, 2);
        $subtotal += $lineTotal;
        $orderItems[] = [
            'id' => $productId,
            'name' => $product['name'],
            'unitPrice' => $unitPrice,
            'quantity' => $quantity,
            'lineTotal' => $lineTotal,
        ];
    }

    $orderNumber = 'HB-' . gmdate('ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
    $orderStatement = $pdo->prepare(
        "INSERT INTO customer_orders
          (order_number, customer_id, customer_name, customer_email, customer_phone,
           destination_country, delivery_address, delivery_latitude, delivery_longitude,
           delivery_notes, subtotal_etb, status, payment_status)
         VALUES
          (:order_number, :customer_id, :customer_name, :customer_email, :customer_phone,
           :country, :address, :latitude, :longitude, :notes, :subtotal, 'submitted', 'not_configured')"
    );
    $orderStatement->execute([
        'order_number' => $orderNumber,
        'customer_id' => $customer['id'],
        'customer_name' => $customer['fullName'],
        'customer_email' => $customer['email'],
        'customer_phone' => $phone,
        'country' => $country,
        'address' => $address,
        'latitude' => $latitude,
        'longitude' => $longitude,
        'notes' => $notes === '' ? null : $notes,
        'subtotal' => $subtotal,
    ]);
    $orderId = (int) $pdo->lastInsertId();
    $lineStatement = $pdo->prepare(
        'INSERT INTO customer_order_items (order_id, product_id, product_name, unit_price_etb, quantity, line_total_etb)
         VALUES (:order_id, :product_id, :name, :unit_price, :quantity, :line_total)'
    );
    foreach ($orderItems as $item) {
        $lineStatement->execute([
            'order_id' => $orderId,
            'product_id' => $item['id'],
            'name' => $item['name'],
            'unit_price' => $item['unitPrice'],
            'quantity' => $item['quantity'],
            'line_total' => $item['lineTotal'],
        ]);
    }
    $pdo->commit();
    CustomerAuth::respond([
        'success' => true,
        'order' => [
            'id' => $orderId,
            'orderNumber' => $orderNumber,
            'status' => 'submitted',
            'paymentStatus' => 'not_configured',
            'subtotalEtb' => round($subtotal, 2),
            'deliveryFeeEtb' => null,
            'totalEtb' => null,
            'items' => $orderItems,
        ],
        'message' => 'Your order request is saved. The store must confirm delivery and payment before it is accepted.',
    ], 201);
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Customer order submission failed: ' . $exception->getMessage());
    CustomerAuth::respond(['message' => 'The store could not save your order request. Try again later.'], 503);
}

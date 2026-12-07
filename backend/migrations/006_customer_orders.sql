CREATE TABLE IF NOT EXISTS customer_orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_number VARCHAR(24) NOT NULL,
    customer_id BIGINT UNSIGNED NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_email VARCHAR(254) NOT NULL,
    customer_phone VARCHAR(40) NOT NULL,
    destination_country CHAR(2) NOT NULL,
    delivery_address VARCHAR(500) NOT NULL,
    delivery_latitude DECIMAL(10, 7) NOT NULL,
    delivery_longitude DECIMAL(10, 7) NOT NULL,
    delivery_notes VARCHAR(1000) NULL,
    subtotal_etb DECIMAL(12, 2) NOT NULL,
    delivery_fee_etb DECIMAL(12, 2) NULL,
    total_etb DECIMAL(12, 2) NULL,
    status ENUM('submitted', 'confirmed', 'cancelled', 'fulfilled') NOT NULL DEFAULT 'submitted',
    payment_status ENUM('not_configured', 'pending', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'not_configured',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_customer_orders_number (order_number),
    KEY idx_customer_orders_customer_created (customer_id, created_at),
    KEY idx_customer_orders_status_created (status, created_at),
    CONSTRAINT fk_customer_orders_customer FOREIGN KEY (customer_id)
        REFERENCES customers (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customer_order_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id BIGINT UNSIGNED NOT NULL,
    product_id BIGINT UNSIGNED NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    unit_price_etb DECIMAL(12, 2) NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    line_total_etb DECIMAL(12, 2) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_customer_order_items_order (order_id),
    CONSTRAINT fk_customer_order_items_order FOREIGN KEY (order_id)
        REFERENCES customer_orders (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

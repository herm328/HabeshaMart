CREATE TABLE IF NOT EXISTS admin_runtime_settings (
    setting_key VARCHAR(60) NOT NULL,
    setting_json JSON NOT NULL,
    updated_by BIGINT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (setting_key),
    CONSTRAINT fk_runtime_setting_editor
        FOREIGN KEY (updated_by) REFERENCES admin_users (id)
        ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_payment_gateways (
    gateway_code VARCHAR(60) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    is_enabled TINYINT(1) NOT NULL DEFAULT 0,
    environment ENUM('sandbox', 'live') NOT NULL DEFAULT 'sandbox',
    supported_currencies_json JSON NOT NULL,
    credentials_ciphertext TEXT NULL,
    api_key_configured TINYINT(1) NOT NULL DEFAULT 0,
    public_key_configured TINYINT(1) NOT NULL DEFAULT 0,
    updated_by BIGINT UNSIGNED NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (gateway_code),
    CONSTRAINT fk_payment_gateway_editor
        FOREIGN KEY (updated_by) REFERENCES admin_users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO admin_payment_gateways
    (gateway_code, display_name, supported_currencies_json)
VALUES
    ('telebirr', 'Telebirr', JSON_ARRAY('ETB')),
    ('chapa', 'Chapa', JSON_ARRAY('ETB')),
    ('cbe_birr', 'CBE Birr', JSON_ARRAY('ETB')),
    ('afri_pay', 'AfriPay', JSON_ARRAY('ETB')),
    ('santim_pay', 'SantimPay', JSON_ARRAY('ETB')),
    ('paypal', 'PayPal', JSON_ARRAY('USD')),
    ('international_gateway', 'Other international gateway', JSON_ARRAY('USD', 'EUR', 'GBP'))
ON DUPLICATE KEY UPDATE
    display_name = VALUES(display_name),
    supported_currencies_json = VALUES(supported_currencies_json);

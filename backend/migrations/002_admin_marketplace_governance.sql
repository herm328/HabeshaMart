CREATE TABLE IF NOT EXISTS admin_category_commissions (
    category_key VARCHAR(120) NOT NULL,
    category_label VARCHAR(120) NOT NULL,
    commission_percent DECIMAL(5,2) NULL,
    updated_by BIGINT UNSIGNED NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (category_key),
    CONSTRAINT fk_category_commission_editor
        FOREIGN KEY (updated_by) REFERENCES admin_users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seller_kyc_reviews (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    seller_reference VARCHAR(120) NOT NULL,
    business_name VARCHAR(180) NOT NULL,
    country_code CHAR(2) NOT NULL,
    registration_document_ref VARCHAR(255) NULL,
    tax_document_ref VARCHAR(255) NULL,
    status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by BIGINT UNSIGNED NULL,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    review_note TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_seller_kyc_status_submitted (status, submitted_at),
    KEY idx_seller_kyc_seller (seller_reference),
    CONSTRAINT fk_seller_kyc_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES admin_users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS marketplace_disputes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_reference VARCHAR(120) NOT NULL,
    buyer_reference VARCHAR(120) NOT NULL,
    seller_reference VARCHAR(120) NOT NULL,
    dispute_summary TEXT NOT NULL,
    disputed_amount DECIMAL(14,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    status ENUM('open', 'resolved') NOT NULL DEFAULT 'open',
    resolution ENUM('refund_approved', 'partial_refund', 'refund_denied') NULL,
    resolution_amount DECIMAL(14,2) NULL,
    resolution_note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_by BIGINT UNSIGNED NULL,
    resolved_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id),
    KEY idx_marketplace_disputes_status_created (status, created_at),
    KEY idx_marketplace_disputes_order (order_reference),
    CONSTRAINT fk_marketplace_dispute_resolver
        FOREIGN KEY (resolved_by) REFERENCES admin_users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS social_business_pages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    platform_page_id VARCHAR(120) NOT NULL,
    business_name VARCHAR(180) NOT NULL,
    page_handle VARCHAR(120) NULL,
    status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
    review_note TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by BIGINT UNSIGNED NULL,
    reviewed_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_social_business_platform_page (platform_page_id),
    KEY idx_social_business_status_created (status, created_at),
    CONSTRAINT fk_social_business_reviewer
        FOREIGN KEY (reviewed_by) REFERENCES admin_users (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

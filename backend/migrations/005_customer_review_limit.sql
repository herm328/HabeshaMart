ALTER TABLE customer_reviews
    ADD UNIQUE KEY uq_customer_reviews_author (customer_id);

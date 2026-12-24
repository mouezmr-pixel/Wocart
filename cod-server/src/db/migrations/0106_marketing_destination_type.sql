-- Preserve Meta's ad-set destination so the store-sales report can distinguish website ads from messaging destinations.
ALTER TABLE marketing_objects ADD COLUMN destination_type TEXT;

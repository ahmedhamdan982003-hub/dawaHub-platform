BEGIN;

DO $$
BEGIN
  CREATE TYPE packaging_unit_type AS ENUM ('Strip', 'Packet', 'Bottle', 'Pack');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE inventory_batches
  ADD COLUMN IF NOT EXISTS discount numeric(10, 2) DEFAULT 0;

ALTER TABLE inventory_batches
  ADD COLUMN IF NOT EXISTS packaging_unit packaging_unit_type;

COMMIT;

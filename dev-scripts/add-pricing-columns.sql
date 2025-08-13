-- Add new pricing columns to products table
ALTER TABLE products 
ADD COLUMN msrp DECIMAL(10,2),
ADD COLUMN sale_price DECIMAL(10,2),
ADD COLUMN price_locked BOOLEAN DEFAULT false,
ADD COLUMN clearance BOOLEAN DEFAULT false,
ADD COLUMN pricing_seed INTEGER;

-- Backfill existing data
-- Set salePrice to current price, and msrp to price * 1.25 (rounded)
UPDATE products 
SET 
  sale_price = price,
  msrp = ROUND(price * 1.25, 2),
  pricing_seed = id,
  price_locked = false,
  clearance = false
WHERE sale_price IS NULL;

-- Create index for price_locked for efficient queries
CREATE INDEX idx_products_price_locked ON products(price_locked);
CREATE INDEX idx_products_category ON products(category);
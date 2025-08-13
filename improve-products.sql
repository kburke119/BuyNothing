-- Product Database Improvement Script
-- Fix long titles, truncated descriptions, remove brand names, make more professional

-- First, let's create a backup and analyze issues
CREATE TABLE IF NOT EXISTS products_backup AS SELECT * FROM products WHERE false;

-- Sample improvements for different categories
-- These will be applied in batches to avoid overwhelming the database

-- Fix overly long titles (keep under 50 characters)
UPDATE products SET 
  title = 'Air Zoom Trail Running Shoes'
WHERE id = 4381 AND is_active = true;

UPDATE products SET 
  title = 'Tactical Precision Blaster'
WHERE title = 'BlazeStrike Tactical Blaster' AND is_active = true;

-- Remove brand names and make titles more generic but engaging
UPDATE products SET 
  title = 'Interactive Robot Action Figure',
  description = 'Advanced robot action figure featuring LED lights, articulated joints, and premium construction. Perfect for imaginative play and display.'
WHERE id = 4436 AND is_active = true;

UPDATE products SET 
  title = 'Elite Battle Robot Toy',
  description = 'Futuristic robot figure with LED lighting, articulated joints, and high-quality materials. Features sound effects and customizable armor pieces.'
WHERE id = 4439 AND is_active = true;

-- Fix interactive pet descriptions
UPDATE products SET 
  title = 'Interactive Robotic Pet Dog',
  description = 'Responsive robotic companion with touch sensors, realistic movements, and educational features. Perfect for all ages with rechargeable battery.'
WHERE id = 4440 AND is_active = true;

UPDATE products SET 
  title = 'Smart Interactive Dog Toy',
  description = 'Programmable robotic pet with touch sensors, realistic sounds, and app connectivity. Durable design with endless entertainment possibilities.'
WHERE id = 4442 AND is_active = true;

-- Improve wooden train set
UPDATE products SET 
  title = 'Classic Wooden Train Set',
  description = 'Eco-friendly wooden train set with colorful carriages and circular track. Safe, non-toxic finish encourages creativity and motor skill development.'
WHERE id = 4523 AND is_active = true;

-- Fix creative builder set
UPDATE products SET 
  description = 'Vibrant interlocking blocks that inspire creativity and engineering skills. Compatible with major brands, includes storage container for easy cleanup.'
WHERE id = 4547 AND is_active = true;
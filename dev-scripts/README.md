# Product Management Scripts

This directory contains scripts for managing the BuyNothing product catalog with Cloudinary integration and AI-powered product generation.

## Core Scripts

### `smart-cloudinary-sync.cjs`
**Purpose**: Main sync script that adds new products while preserving existing ones
**Usage**: `node smart-cloudinary-sync.cjs`
**What it does**:
- Fetches all images from Cloudinary justbuynothing folder
- Compares against existing products in database
- Adds only new products to avoid duplicates
- Generates basic product details with realistic pricing

### `update-product-names.ts`
**Purpose**: Enhances generic product names with AI-generated authentic names
**Usage**: `cd server && npx tsx update-product-names.ts`
**What it does**:
- Finds products with generic names (Classic Product, Premium, etc.)
- Uses GPT-4o vision to analyze product images
- Generates branded names in [Brand Name] [Product Description] format
- Updates descriptions and features based on image analysis

### `verify-products.cjs`
**Purpose**: Health check for the entire product catalog
**Usage**: `node verify-products.cjs`
**What it does**:
- Counts total products and compares to expected 759
- Shows breakdown by category
- Identifies products needing AI enhancement
- Reports any missing images or data issues

### `cleanup-orphaned-products.cjs`
**Purpose**: Removes products whose Cloudinary images have been deleted
**Usage**: `node cleanup-orphaned-products.cjs`
**What it does**:
- Compares database products with current Cloudinary images
- Identifies products with missing image files
- Safely removes orphaned products from database

### `add-missing-categories.cjs`
**Purpose**: Emergency script to restore missing product categories
**Usage**: `node add-missing-categories.cjs`
**What it does**:
- Checks for missing categories (beauty, electronics, home-kitchen)
- Adds products from these categories if they're missing
- Fixes category naming issues

## Typical Workflows

### Adding New Products
1. Upload new Midjourney images to Cloudinary in category folders
2. Run: `node smart-cloudinary-sync.cjs`
3. Run: `cd server && npx tsx update-product-names.ts`
4. Verify: `node verify-products.cjs`

### Removing Products
1. Delete images from Cloudinary
2. Run: `node cleanup-orphaned-products.cjs`
3. Verify: `node verify-products.cjs`

### Emergency Recovery
If products disappear or categories are missing:
1. `node smart-cloudinary-sync.cjs` (restores from Cloudinary)
2. `node add-missing-categories.cjs` (fixes missing categories)
3. `node verify-products.cjs` (confirms recovery)

## Database Schema
Products table includes:
- `id`, `title`, `description`, `price`, `image`, `category`
- `rating`, `rating_count`, `features`, `brand`, `model`
- `subcategory`, `detailed_description`, `midjourney_prompt`

## Environment Requirements
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `DATABASE_URL` (Neon PostgreSQL)
- `OPENAI_API_KEY` (for AI product generation)

## Error Handling
All scripts include comprehensive error handling and will report issues without corrupting existing data. The smart sync system is designed to be safe to run multiple times.
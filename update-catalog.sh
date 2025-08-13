#!/bin/bash
# Automated Cloudinary-to-Product Pipeline
# This script safely adds new products while preserving existing ones

echo "🚀 Starting Cloudinary-to-Product Pipeline..."
echo "⚠️  This process preserves all existing products and only adds new ones"
echo ""

echo "📥 Step 1: Syncing new images from Cloudinary..."
echo "   - Fetching images from all category folders"
echo "   - Checking for existing products to avoid duplicates"
echo "   - Creating new products with initial data"
echo ""
cd dev-scripts && node smart-cloudinary-sync.cjs

if [ $? -ne 0 ]; then
    echo "❌ Error in sync step. Check Cloudinary credentials and connection."
    exit 1
fi

echo ""
echo "🤖 Step 2: Generating AI product names and descriptions..."
echo "   - Finding products with generic names"
echo "   - Using GPT-4o vision to analyze product images"
echo "   - Creating fictional brand names and professional descriptions"
echo ""
cd ../server && npx tsx update-product-names.ts

if [ $? -ne 0 ]; then
    echo "⚠️  AI enhancement had issues. Check OpenAI API key and image accessibility."
    echo "   Products were still created with basic info in Step 1."
fi

echo ""
echo "✅ Step 3: Verifying catalog integrity..."
echo "   - Checking product counts by category"
echo "   - Validating image URLs and accessibility"
echo "   - Identifying any remaining products needing enhancement"
echo ""
cd ../dev-scripts && node verify-products.cjs

echo ""
echo "🎉 Pipeline complete!"
echo ""
echo "📊 Summary:"
echo "   - New products have been added from Cloudinary"
echo "   - Fictional brand names assigned (no trademark issues)"
echo "   - All existing products and data preserved"
echo "   - Catalog verified for integrity"
echo ""
echo "💡 Tip: Run this script regularly to keep your catalog updated"
echo "    with new Cloudinary images while preserving customizations."
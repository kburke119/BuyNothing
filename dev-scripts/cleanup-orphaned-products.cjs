const { v2: cloudinary } = require('cloudinary');
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function cleanupOrphanedProducts() {
  console.log('🧹 Cleaning up orphaned products (products without corresponding Cloudinary images)...\n');
  
  try {
    const client = await pool.connect();
    
    // Get all current Cloudinary images
    console.log('📸 Fetching current Cloudinary images...');
    const cloudinaryImages = [];
    let nextCursor = null;
    
    do {
      const result = await cloudinary.api.resources({
        type: 'upload',
        prefix: 'justbuynothing/',
        max_results: 500,
        next_cursor: nextCursor
      });
      
      cloudinaryImages.push(...result.resources);
      nextCursor = result.next_cursor;
    } while (nextCursor);
    
    console.log(`Found ${cloudinaryImages.length} images in Cloudinary`);
    
    // Create set of existing image URLs
    const existingImageUrls = new Set(
      cloudinaryImages.map(img => 
        `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${img.public_id}`
      )
    );
    
    // Get all products from database
    const allProducts = await client.query('SELECT id, image, title FROM products');
    console.log(`Found ${allProducts.rows.length} products in database`);
    
    // Find orphaned products
    const orphanedProducts = allProducts.rows.filter(product => 
      !existingImageUrls.has(product.image)
    );
    
    if (orphanedProducts.length === 0) {
      console.log('\n✅ No orphaned products found. Catalog is clean!');
    } else {
      console.log(`\n🗑️ Found ${orphanedProducts.length} orphaned products to remove:`);
      
      for (const product of orphanedProducts) {
        console.log(`   - ${product.title} (ID: ${product.id})`);
        
        // Remove orphaned product
        await client.query('DELETE FROM products WHERE id = $1', [product.id]);
      }
      
      console.log(`\n✅ Removed ${orphanedProducts.length} orphaned products`);
    }
    
    // Final verification
    const finalCount = await client.query('SELECT COUNT(*) as count FROM products');
    console.log(`\n📊 Final product count: ${finalCount.rows[0].count}`);
    
    await client.release();
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  }
}

cleanupOrphanedProducts();
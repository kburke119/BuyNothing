const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function verifyProducts() {
  console.log('🔍 Verifying product catalog integrity...\n');
  
  try {
    const client = await pool.connect();
    
    // Check total product count
    const totalResult = await client.query('SELECT COUNT(*) as count FROM products');
    const totalProducts = totalResult.rows[0].count;
    
    // Check products by category
    const categoryResult = await client.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category 
      ORDER BY count DESC
    `);
    
    // Check for generic names that need AI enhancement
    const genericResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM products 
      WHERE title LIKE '%Classic Product%' 
         OR title LIKE '%Premium Product%' 
         OR title LIKE '%Quality Product%'
         OR title LIKE '%Elite Product%'
         OR title LIKE '%Advanced Product%'
         OR title LIKE '%LifeStyle Product%'
    `);
    
    // Check for missing images
    const imageResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM products 
      WHERE image IS NULL OR image = ''
    `);
    
    console.log('📊 Product Catalog Status:');
    console.log(`   Total Products: ${totalProducts}`);
    console.log(`   Expected: 759 authentic Midjourney images\n`);
    
    console.log('📦 Category Breakdown:');
    categoryResult.rows.forEach(row => {
      console.log(`   ${row.category}: ${row.count} products`);
    });
    
    console.log('\n🏷️ Product Quality:');
    console.log(`   Generic names needing AI enhancement: ${genericResult.rows[0].count}`);
    console.log(`   Missing images: ${imageResult.rows[0].count}`);
    
    // Health check
    const issues = [];
    if (totalProducts < 700) issues.push('Low product count');
    if (genericResult.rows[0].count > 50) issues.push('Too many generic names');
    if (imageResult.rows[0].count > 0) issues.push('Missing product images');
    if (categoryResult.rows.length < 7) issues.push('Missing product categories');
    
    if (issues.length === 0) {
      console.log('\n✅ Catalog Status: HEALTHY');
      console.log('   All systems operational');
    } else {
      console.log('\n⚠️ Catalog Status: NEEDS ATTENTION');
      issues.forEach(issue => console.log(`   - ${issue}`));
    }
    
    await client.release();
    
  } catch (error) {
    console.error('❌ Error verifying products:', error);
  }
}

verifyProducts();
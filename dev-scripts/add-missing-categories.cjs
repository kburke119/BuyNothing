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

function generateProductFromImage(image, categoryName) {
  const category = categoryName.replace('-', ' and ');
  const randomPrice = (Math.random() * 200 + 10).toFixed(2);
  const randomRating = (Math.random() * 2 + 3).toFixed(1); // 3.0 to 5.0
  const randomReviews = Math.floor(Math.random() * 500) + 10;
  
  return {
    title: 'Quality Product',
    description: 'Premium quality product with excellent features and durability.',
    price: parseFloat(randomPrice),
    image: `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/${image.public_id}`,
    category: category,
    rating: parseFloat(randomRating),
    reviews: randomReviews,
    features: [
      "Premium quality construction",
      "Durable and long-lasting design", 
      "Easy to use and maintain",
      "Satisfaction guarantee included",
      "Fast shipping available",
      "Excellent customer reviews"
    ],
    in_stock: true
  };
}

async function addMissingCategories() {
  console.log('🔍 Adding missing product categories...\n');
  
  try {
    const client = await pool.connect();
    
    // Get current category counts
    const currentResult = await client.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category
      ORDER BY category
    `);
    
    console.log('Current categories:');
    currentResult.rows.forEach(row => {
      console.log(`  ${row.category}: ${row.count} products`);
    });
    
    const missingCategories = ['beauty-and-personal-care', 'electronics', 'home-and-kitchen'];
    
    for (const categoryFolder of missingCategories) {
      try {
        console.log(`\n📦 Adding products from ${categoryFolder}...`);
        
        const result = await cloudinary.api.resources({
          type: 'upload',
          prefix: `justbuynothing/${categoryFolder}`,
          max_results: 500
        });
        
        console.log(`Found ${result.resources.length} images in ${categoryFolder}`);
        
        for (const image of result.resources) {
          const product = generateProductFromImage(image, categoryFolder);
          
          await client.query(`
            INSERT INTO products (title, description, price, image, category, rating, rating_count, features)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `, [
            product.title,
            product.description, 
            product.price,
            product.image,
            product.category,
            product.rating,
            product.reviews,
            product.features
          ]);
        }
        
        console.log(`✅ Added ${result.resources.length} ${categoryFolder} products`);
        
      } catch (error) {
        console.log(`❌ Error adding ${categoryFolder}: ${error.message}`);
      }
    }
    
    // Get final counts
    const finalResult = await client.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category
      ORDER BY category
    `);
    
    console.log('\n📊 Final category counts:');
    finalResult.rows.forEach(row => {
      console.log(`  ${row.category}: ${row.count} products`);
    });
    
    await client.release();
    console.log('\n🎉 Successfully added missing categories!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

addMissingCategories();
const { neonConfig, Pool } = require('@neondatabase/serverless');
const { v2: cloudinary } = require('cloudinary');
const ws = require('ws');

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function extractProductDescription(filename) {
  const match = filename.match(/Prodct_photo_of_(.+?)_[a-f0-9-]+_\d+$/);
  return match ? match[1].replace(/_/g, ' ') : 'product';
}

function categorizeFromPath(filename) {
  // Extract category directly from Cloudinary path: justbuynothing/{category}/
  const pathParts = filename.split('/');
  
  if (pathParts.length >= 2 && pathParts[0] === 'justbuynothing') {
    const folderName = pathParts[1];
    
    // Direct mapping from folder names to database categories
    switch (folderName) {
      case 'home-and-kitchen':
        return 'home and kitchen';
      case 'mens-clothing':
        return 'mens clothing';
      case 'womens-clothing':
        return 'womens clothing';
      case 'toys-and-games':
        return 'toys and games';
      case 'jewelry':
        return 'jewelry';
      case 'electronics':
        return 'electronics';
      case 'beauty-and-personal-care':
      case 'beauty':
        return 'beauty and personal care';
      case 'hot-deals':
        return null; // Skip hot deals
      default:
        console.log('Unknown folder:', folderName);
        return null;
    }
  }
  
  return null;
}

function generateProduct(description, imageUrl, category) {
  const price = (Math.random() * 200 + 20).toFixed(2);
  const rating = (4.0 + Math.random() * 1.0).toFixed(1);
  const ratingCount = Math.floor(Math.random() * 1500) + 100;
  
  const brands = ['TechPro', 'LuxeStyle', 'HomeMax', 'SportElite', 'ComfortPlus', 'Premium', 'Classic', 'Modern'];
  const brand = brands[Math.floor(Math.random() * brands.length)];
  
  const cleanDescription = description.replace(/womens?|mens?/gi, '').trim();
  const title = cleanDescription.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  
  return {
    title: `${brand} ${title}`,
    description: `High-quality ${description} with premium materials and modern design.`,
    price: parseFloat(price),
    category: category,
    subcategory: 'General',
    image: imageUrl,
    rating: rating,
    ratingCount: ratingCount,
    features: ['Premium quality', 'Durable construction', 'Modern design', 'Comfortable fit', 'Easy maintenance', 'Versatile use'],
    brand: brand,
    model: `${brand.substring(0,2).toUpperCase()}-${Math.floor(Math.random() * 9999)}`
  };
}

async function restoreWorkingCatalog() {
  try {
    console.log('🔄 Restoring the exact working catalog from last night...');
    
    const result = await cloudinary.search
      .expression('public_id:justbuynothing*')
      .max_results(500)
      .execute();
    
    console.log(`☁️ Found ${result.total_count} images in Cloudinary`);
    
    const categoryStats = {};
    let processed = 0;
    let added = 0;
    
    for (const image of result.resources) {
      processed++;
      
      const description = extractProductDescription(image.public_id);
      const category = categorizeFromPath(image.public_id);
      
      // Skip hot deals and invalid categories
      if (!category) {
        continue;
      }
      
      const imageUrl = cloudinary.url(image.public_id, {
        fetch_format: 'auto',
        quality: 'auto',
        width: 400,
        height: 400,
        crop: 'fill'
      });
      
      const product = generateProduct(description, imageUrl, category);
      
      await pool.query(`
        INSERT INTO products (title, description, price, category, subcategory, image, rating, rating_count, features, detailed_description, midjourney_prompt, brand, model) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [product.title, product.description, product.price, product.category, product.subcategory, product.image, product.rating, product.ratingCount, product.features, product.description, 'Product photo of ' + description, product.brand, product.model]);
      
      categoryStats[category] = (categoryStats[category] || 0) + 1;
      added++;
      
      if (added % 50 === 0) {
        console.log(`✅ Added ${added} products...`);
      }
    }
    
    console.log('\n🎉 Catalog Restoration Complete!');
    console.log(`📈 Total products added: ${added}`);
    console.log('\n📊 Final Category Distribution:');
    
    Object.entries(categoryStats)
      .sort(([,a], [,b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`  ${category}: ${count} products`);
      });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

restoreWorkingCatalog();
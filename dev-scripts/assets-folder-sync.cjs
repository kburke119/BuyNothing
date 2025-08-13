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

function extractCategoryFromFilename(filename) {
  const name = filename.toLowerCase();
  
  // Check for category keywords in filename
  if (name.includes('electronics') || name.includes('laptop') || name.includes('camera') || 
      name.includes('headphone') || name.includes('phone') || name.includes('computer')) {
    return 'electronics';
  }
  
  if (name.includes('home') || name.includes('kitchen') || name.includes('appliance') || 
      name.includes('blender') || name.includes('mixer') || name.includes('furniture')) {
    return 'home and kitchen';
  }
  
  if (name.includes('mens') || name.includes('men') || name.includes('blazer') || 
      name.includes('suit') || name.includes('tie')) {
    return 'mens clothing';
  }
  
  if (name.includes('womens') || name.includes('women') || name.includes('dress') || 
      name.includes('blouse') || name.includes('skirt') || name.includes('heels')) {
    return 'womens clothing';
  }
  
  if (name.includes('beauty') || name.includes('skincare') || name.includes('makeup') || 
      name.includes('lipstick') || name.includes('serum') || name.includes('cosmetic')) {
    return 'beauty and personal care';
  }
  
  if (name.includes('jewelry') || name.includes('necklace') || name.includes('earring') || 
      name.includes('ring') || name.includes('bracelet') || name.includes('watch')) {
    return 'jewelry';
  }
  
  if (name.includes('toy') || name.includes('game') || name.includes('puzzle') || 
      name.includes('doll') || name.includes('action') || name.includes('board')) {
    return 'toys and games';
  }
  
  return null; // Skip if no category found
}

function extractProductName(filename) {
  // Remove path and extension
  const baseName = filename.split('/').pop().replace(/\.(jpg|jpeg|png|webp)$/i, '');
  
  // Try to extract meaningful product name
  const cleaned = baseName
    .replace(/^\d+_?/, '') // Remove leading numbers
    .replace(/_v\d+$/, '') // Remove version numbers
    .replace(/[_-]/g, ' ') // Replace underscores and dashes with spaces
    .toLowerCase()
    .trim();
  
  return cleaned || 'product';
}

function generateProduct(filename, imageUrl, category) {
  const productName = extractProductName(filename);
  const price = (Math.random() * 200 + 20).toFixed(2);
  const rating = (4.0 + Math.random() * 1.0).toFixed(1);
  const ratingCount = Math.floor(Math.random() * 1500) + 100;
  
  const brands = ['TechPro', 'LuxeStyle', 'HomeMax', 'SportElite', 'ComfortPlus', 'Premium', 'Classic', 'Modern'];
  const brand = brands[Math.floor(Math.random() * brands.length)];
  
  const title = productName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  
  return {
    title: `${brand} ${title}`,
    description: `High-quality ${productName} with premium materials and modern design.`,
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

async function syncFromAssetsFolder() {
  try {
    console.log('🔄 Syncing products from assets folder...');
    
    const result = await cloudinary.search
      .expression('folder:assets')
      .max_results(500)
      .execute();
    
    console.log(`☁️ Found ${result.total_count} images in assets folder`);
    
    const categoryStats = {};
    let processed = 0;
    let added = 0;
    
    for (const image of result.resources) {
      processed++;
      
      const category = extractCategoryFromFilename(image.public_id);
      
      // Skip if no category found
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
      
      const product = generateProduct(image.public_id, imageUrl, category);
      
      await pool.query(`
        INSERT INTO products (title, description, price, category, subcategory, image, rating, rating_count, features, detailed_description, midjourney_prompt, brand, model) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [product.title, product.description, product.price, product.category, product.subcategory, product.image, product.rating, product.ratingCount, product.features, product.description, 'Product photo', product.brand, product.model]);
      
      categoryStats[category] = (categoryStats[category] || 0) + 1;
      added++;
      
      if (added % 50 === 0) {
        console.log(`✅ Added ${added} products...`);
      }
    }
    
    console.log('\n🎉 Assets Sync Complete!');
    console.log(`📈 Total products added: ${added}`);
    console.log('\n📊 Category Distribution:');
    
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

syncFromAssetsFolder();
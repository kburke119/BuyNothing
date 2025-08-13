const { v2: cloudinary } = require('cloudinary');
const { neonConfig, Pool } = require('@neondatabase/serverless');
const ws = require('ws');
const fs = require('fs');
const path = require('path');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function extractProductDescription(filename) {
  // Try multiple filename patterns to extract meaningful descriptions
  
  // Pattern 1: Prodct_photo_of_Description_hash_number
  let match = filename.match(/Prodct_photo_of_(.+?)_[a-f0-9-]+_\d+$/);
  if (match) {
    return match[1].replace(/_/g, ' ');
  }
  
  // Pattern 2: Simple numbered filename with descriptive text
  match = filename.match(/(\d+)_(.+?)_v\d+$/);
  if (match) {
    return match[2].replace(/-/g, ' ').replace(/_/g, ' ');
  }
  
  // Pattern 3: Extract from path segments
  const pathParts = filename.split('/');
  const lastPart = pathParts[pathParts.length - 1];
  
  // Remove file extension and extract meaningful parts
  const cleanName = lastPart.replace(/\.(png|jpg|jpeg)$/, '');
  
  // Try to extract descriptive text from various patterns
  match = cleanName.match(/^(\d+)_(.+?)(?:_v\d+)?$/);
  if (match) {
    let description = match[2]
      .replace(/-/g, ' ')
      .replace(/_/g, ' ')
      .toLowerCase();
    
    // Clean up hash strings and unwanted patterns
    description = description.replace(/\b[a-f0-9]{8}\b/g, ''); // Remove 8-char hex
    description = description.replace(/\b[a-f0-9]{4}\b/g, ''); // Remove 4-char hex
    description = description.replace(/\s+/g, ' ').trim(); // Clean whitespace
    
    // Return meaningful description or generate based on category
    if (description.length > 3 && !description.includes('prod') && !description.match(/^[a-f0-9\s]+$/)) {
      return description;
    }
  }
  
  // Fallback: generate description based on category
  const category = categorizeProduct(filename);
  const categoryDescriptions = {
    'electronics': ['smartphone', 'laptop', 'headphones', 'camera', 'tablet', 'smartwatch'],
    'home and kitchen': ['coffee maker', 'blender', 'cookware set', 'storage container', 'kitchen tool'],
    'mens clothing': ['casual shirt', 'dress shirt', 'jacket', 'pants', 'blazer'],
    'womens clothing': ['dress', 'blouse', 'cardigan', 'skirt', 'top'],
    'beauty and personal care': ['skincare cream', 'makeup palette', 'hair product', 'fragrance', 'beauty tool'],
    'jewelry': ['necklace', 'earrings', 'bracelet', 'ring', 'watch'],
    'toys and games': ['educational toy', 'puzzle', 'board game', 'action figure', 'building set']
  };
  
  const descriptions = categoryDescriptions[category] || ['item', 'accessory', 'gadget'];
  return descriptions[Math.floor(Math.random() * descriptions.length)];
}

function categorizeProduct(filename) {
  // Extract category from Cloudinary filename structure: justbuynothing/{category}/...
  const pathParts = filename.split('/');
  
  if (pathParts.length >= 2 && pathParts[0] === 'justbuynothing') {
    const categoryFolder = pathParts[1].toLowerCase();
    
    // Map folder names to our database categories
    const categoryMap = {
      'electronics': 'electronics',
      'home-and-kitchen': 'home and kitchen',
      'home-kitchen': 'home and kitchen',
      'mens-clothing': 'mens clothing',
      'mens': 'mens clothing',
      'womens-clothing': 'womens clothing',
      'womens': 'womens clothing',
      'beauty-and-personal-care': 'beauty and personal care',
      'beauty': 'beauty and personal care',
      'jewelry': 'jewelry',
      'toys-and-games': 'toys and games',
      'toys': 'toys and games',
      'games': 'toys and games',
      'hot-deals': null // Skip hot deals
    };
    
    // Check if we have a direct mapping
    if (categoryMap.hasOwnProperty(categoryFolder)) {
      return categoryMap[categoryFolder]; // This will return null for hot-deals
    }
    
    // If no direct mapping, try partial matches
    for (const [key, value] of Object.entries(categoryMap)) {
      if (categoryFolder.includes(key.replace('-', ' ')) || key.includes(categoryFolder)) {
        return value;
      }
    }
  }
  
  // Fallback to filename analysis if no category folder found
  const desc = filename.toLowerCase();
  
  if (desc.includes('electronics') || desc.includes('laptop') || desc.includes('camera') || desc.includes('headphone')) {
    return 'electronics';
  } else if (desc.includes('home') || desc.includes('kitchen')) {
    return 'home and kitchen';
  } else if (desc.includes('mens') || desc.includes('shirt') || desc.includes('blazer')) {
    return 'mens clothing';
  } else if (desc.includes('womens') || desc.includes('dress') || desc.includes('blouse')) {
    return 'womens clothing';
  } else if (desc.includes('beauty') || desc.includes('makeup') || desc.includes('skincare')) {
    return 'beauty and personal care';
  } else if (desc.includes('jewelry') || desc.includes('necklace') || desc.includes('ring')) {
    return 'jewelry';
  } else if (desc.includes('toy') || desc.includes('game') || desc.includes('puzzle')) {
    return 'toys and games';
  }
  
  return 'electronics'; // Default fallback
}

function generateProduct(description, imageUrl, category) {
  const price = (Math.random() * 200 + 20).toFixed(2);
  const rating = (4.0 + Math.random() * 1.0).toFixed(1);
  const ratingCount = Math.floor(Math.random() * 1500) + 100;
  
  const brands = ['TechPro', 'LifeStyle', 'Premium', 'Quality', 'Elite', 'Modern', 'Classic', 'Advanced'];
  const brand = brands[Math.floor(Math.random() * brands.length)];
  
  return {
    title: "Classic Product", // Generic placeholder for new products - enhancer will update this
    description: `Professional ${description} designed for quality and performance.`,
    price: parseFloat(price),
    category: category,
    subcategory: 'General',
    image: imageUrl,
    rating: rating,
    ratingCount: ratingCount,
    features: ['Premium quality', 'Durable design', 'Easy to use', 'Great value', 'Top rated', 'Best seller'],
    brand: brand,
    model: `${brand.substring(0,2).toUpperCase()}-${Math.floor(Math.random() * 9999)}`
  };
}

// Helper functions for incremental sync
function readLastSyncTimestamp() {
  const syncFilePath = path.join(__dirname, '.last_sync.json');
  try {
    if (fs.existsSync(syncFilePath)) {
      const data = JSON.parse(fs.readFileSync(syncFilePath, 'utf8'));
      return data.lastSync;
    }
  } catch (error) {
    console.warn('⚠️ Could not read last sync timestamp, falling back to beginning of time');
  }
  return '2020-01-01T00:00:00.000Z'; // Beginning of time fallback
}

function writeLastSyncTimestamp() {
  const syncFilePath = path.join(__dirname, '.last_sync.json');
  const timestamp = new Date().toISOString();
  try {
    fs.writeFileSync(syncFilePath, JSON.stringify({ lastSync: timestamp }, null, 2));
    console.log(`✅ Updated last sync timestamp to ${timestamp}`);
  } catch (error) {
    console.error('❌ Failed to write sync timestamp:', error);
  }
}

async function smartCloudinarySync(targetCategory = null) {
  console.log('🔄 Smart Cloudinary Sync - Incremental sync preserving existing data...');
  
  try {
    // Get existing product images to avoid duplicates
    const existingProducts = await pool.query('SELECT image FROM products');
    const existingImageUrls = new Set(existingProducts.rows.map(p => p.image));
    
    console.log(`📊 Found ${existingImageUrls.size} existing products to preserve`);
    
    // Get last sync timestamp for incremental sync
    const lastSync = readLastSyncTimestamp();
    console.log(`🕒 Last sync: ${lastSync}`);
    
    // Get only new/updated Cloudinary images since last sync
    const result = await cloudinary.api.resources({
      type: 'upload',
      prefix: 'justbuynothing',
      max_results: 500,
      updated_at: `>=${lastSync}`
    });
    
    console.log(`☁️ Found ${result.resources.length} new/updated images in Cloudinary since last sync`);
    
    // If no new images, skip processing
    if (result.resources.length === 0) {
      console.log('✨ No new images to process - sync complete!');
      return;
    }
    
    let newProductsAdded = 0;
    let skippedExisting = 0;
    
    for (const image of result.resources) {
      const description = extractProductDescription(image.public_id);
      const category = categorizeProduct(image.public_id);
      
      // Skip hot deals and invalid categories
      if (!category) {
        continue;
      }
      
      // Skip if we're targeting a specific category and this isn't it
      if (targetCategory && category !== targetCategory) {
        continue;
      }
      
      const imageUrl = cloudinary.url(image.public_id, {
        fetch_format: 'auto',
        quality: 'auto',
        width: 400,
        height: 400,
        crop: 'fill'
      });
      
      // Check if this image already exists
      if (existingImageUrls.has(imageUrl)) {
        skippedExisting++;
        continue;
      }
      
      // Generate new product
      const product = generateProduct(description, imageUrl, category);
      
      // Insert new product
      await pool.query(`
        INSERT INTO products (title, description, price, category, subcategory, image, rating, rating_count, features, detailed_description, midjourney_prompt, brand, model) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [product.title, product.description, product.price, product.category, product.subcategory, product.image, product.rating, product.ratingCount, product.features, product.description, 'Product photo of ' + description, product.brand, product.model]);
      
      newProductsAdded++;
      
      if (newProductsAdded % 10 === 0) {
        console.log(`✅ Added ${newProductsAdded} new products...`);
      }
    }
    
    console.log(`\n🎉 Incremental Sync Complete!`);
    console.log(`📈 New products added: ${newProductsAdded}`);
    console.log(`⏭️ Existing products preserved: ${skippedExisting}`);
    
    // Update last sync timestamp only if we processed new images
    if (newProductsAdded > 0) {
      writeLastSyncTimestamp();
    }
    
    // Show final category counts
    const categoryStats = await pool.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      WHERE category != 'hot deals' 
      GROUP BY category 
      ORDER BY category
    `);
    
    console.log(`\n📊 Final Category Counts:`);
    categoryStats.rows.forEach(stat => {
      console.log(`  ${stat.category}: ${stat.count} products`);
    });
    
  } catch (error) {
    console.error('❌ Error during sync:', error);
  } finally {
    await pool.end();
  }
}

// Export for use in other scripts
module.exports = { smartCloudinarySync };

// Run if called directly
if (require.main === module) {
  const targetCategory = process.argv[2];
  smartCloudinarySync(targetCategory);
}
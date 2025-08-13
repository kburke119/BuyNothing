const { v2: cloudinary } = require('cloudinary');
const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
const OpenAI = require('openai');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function ingestCloudinaryImages() {
  console.log('🔍 Fetching all justbuynothing images from Cloudinary API...\n');
  
  try {
    // Fetch all resources with justbuynothing prefix
    const results = await cloudinary.search
      .expression('resource_type:image')
      .max_results(500)
      .execute();
    
    // Filter only justbuynothing images
    const justBuyNothingImages = results.resources.filter(resource => 
      resource.public_id.startsWith('justbuynothing/')
    );
    
    console.log(`📸 Found ${justBuyNothingImages.length} authentic Cloudinary images\n`);
    
    if (justBuyNothingImages.length === 0) {
      console.log('❌ No images found with justbuynothing/ prefix');
      return;
    }
    
    const client = await pool.connect();
    
    // Clear existing products to start fresh with authentic images
    await client.query('DELETE FROM products');
    console.log('🗑️ Cleared existing products\n');
    
    let processedCount = 0;
    const batchSize = 10;
    
    for (let i = 0; i < justBuyNothingImages.length; i += batchSize) {
      const batch = justBuyNothingImages.slice(i, i + batchSize);
      
      for (const resource of batch) {
        try {
          const product = await processCloudinaryImage(resource);
          if (product) {
            await insertProduct(client, product);
            processedCount++;
            console.log(`✅ ${processedCount}: ${product.title}`);
          }
        } catch (error) {
          console.log(`❌ Error processing ${resource.public_id}: ${error.message}`);
        }
      }
      
      // Rate limiting - pause between batches
      if (i + batchSize < justBuyNothingImages.length) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
    
    await client.release();
    
    console.log(`\n🎉 Successfully processed ${processedCount} authentic Cloudinary images!`);
    console.log('\nCategory Distribution:');
    
    // Show final category counts
    const categoryResults = await pool.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category 
      ORDER BY count DESC
    `);
    
    categoryResults.rows.forEach(row => {
      console.log(`  ${row.category}: ${row.count} products`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

async function processCloudinaryImage(resource) {
  // Extract category and product name from public_id
  // Format: justbuynothing/category/timestamp_Product_photo_of_description_uuid_version
  const pathParts = resource.public_id.split('/');
  
  if (pathParts.length < 3 || pathParts[0] !== 'justbuynothing') {
    console.log(`⚠️ Skipping non-conforming path: ${resource.public_id}`);
    return null;
  }
  
  const category = pathParts[1];
  const filename = pathParts[2];
  
  // Extract product description from filename
  const productMatch = filename.match(/Product_photo_of_(.+?)_[a-f0-9]{8}-[a-f0-9]{4}/i);
  const productDescription = productMatch ? productMatch[1].replace(/_/g, ' ') : filename.replace(/_/g, ' ');
  
  // Create Cloudinary URL with optimization
  const imageUrl = cloudinary.url(resource.public_id, {
    fetch_format: 'auto',
    quality: 'auto',
    width: 400,
    height: 400,
    crop: 'fill'
  });
  
  // Use AI to analyze the image and generate product details
  try {
    const aiResponse = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: `You are a product catalog expert. Based on the image and product description, generate realistic e-commerce product details. 
          
          Category: ${category}
          Product Description: ${productDescription}
          
          Generate a JSON response with:
          - title: Professional product name (brand + descriptive title)
          - description: 2-3 sentence product description
          - price: Realistic price in USD (no dollar sign)
          - features: Array of 6-8 specific product features
          - rating: Rating between 4.0-5.0
          - ratingCount: Review count between 100-2000
          
          Make it authentic and specific to the category.`
        },
        {
          role: "user", 
          content: [
            {
              type: "text",
              text: `Analyze this ${category} product image and create authentic product details.`
            },
            {
              type: "image_url",
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800
    });
    
    const productData = JSON.parse(aiResponse.choices[0].message.content);
    
    return {
      title: productData.title,
      description: productData.description,
      price: parseFloat(productData.price),
      category: category.replace(/-/g, ' '),
      subcategory: determineSubcategory(category, productData.title),
      image: imageUrl,
      rating: productData.rating.toString(),
      ratingCount: productData.ratingCount,
      features: productData.features
    };
    
  } catch (error) {
    console.log(`⚠️ AI analysis failed for ${resource.public_id}, using fallback`);
    
    // Fallback product generation
    return {
      title: formatProductTitle(productDescription),
      description: `High-quality ${productDescription} perfect for everyday use.`,
      price: generatePrice(category),
      category: category.replace(/-/g, ' '),
      subcategory: determineSubcategory(category, productDescription),
      image: imageUrl,
      rating: (4.0 + Math.random()).toFixed(1),
      ratingCount: Math.floor(Math.random() * 1900) + 100,
      features: generateFeatures(category, productDescription)
    };
  }
}

function formatProductTitle(description) {
  const brands = {
    'electronics': ['TechPro', 'DigitalMax', 'PowerCore', 'SmartTech'],
    'beauty': ['LuxeGlow', 'PureBeauty', 'RadiantSkin', 'GlowFactor'],
    'clothing': ['StyleCraft', 'UrbanFit', 'ClassicWear', 'ModernStyle'],
    'jewelry': ['LuxeGems', 'Elegance', 'GoldCraft', 'PreciousStone'],
    'home': ['HomeStyle', 'ComfortLiving', 'ModernHome', 'ElegantSpace']
  };
  
  const categoryBrands = brands.electronics; // Default fallback
  const brand = categoryBrands[Math.floor(Math.random() * categoryBrands.length)];
  
  return `${brand} ${description.split(' ').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}`;
}

function generatePrice(category) {
  const priceRanges = {
    'electronics': [29.99, 299.99],
    'beauty-and-personal-care': [9.99, 79.99],
    'mens-clothing': [19.99, 89.99],
    'womens-clothing': [24.99, 129.99],
    'jewelry': [29.99, 199.99],
    'home-and-kitchen': [19.99, 149.99]
  };
  
  const range = priceRanges[category] || [19.99, 99.99];
  return parseFloat((Math.random() * (range[1] - range[0]) + range[0]).toFixed(2));
}

function determineSubcategory(category, title) {
  const subcategories = {
    'electronics': ['Gaming', 'Audio', 'Cameras', 'Smart Home', 'Computers'],
    'beauty-and-personal-care': ['Skincare', 'Makeup', 'Hair Care', 'Fragrance', 'Personal Care'],
    'mens-clothing': ['Shirts', 'Pants', 'Outerwear', 'Activewear', 'Accessories'],
    'womens-clothing': ['Dresses', 'Tops', 'Bottoms', 'Outerwear', 'Activewear'],
    'jewelry': ['Necklaces', 'Earrings', 'Bracelets', 'Rings', 'Watches'],
    'home-and-kitchen': ['Kitchen Appliances', 'Home Decor', 'Storage', 'Cleaning', 'Garden']
  };
  
  const options = subcategories[category] || ['General'];
  return options[Math.floor(Math.random() * options.length)];
}

function generateFeatures(category, description) {
  const features = [
    'Premium quality construction',
    'Durable and long-lasting design',
    'Easy to use and maintain',
    'Satisfaction guarantee included',
    'Fast shipping available',
    'Excellent customer reviews'
  ];
  
  return features.slice(0, 6);
}

async function insertProduct(client, product) {
  await client.query(`
    INSERT INTO products (title, description, price, category, subcategory, image, rating, rating_count, features)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `, [
    product.title,
    product.description, 
    product.price,
    product.category,
    product.subcategory,
    product.image,
    product.rating,
    product.ratingCount,
    JSON.stringify(product.features)
  ]);
}

ingestCloudinaryImages();
const { Client } = require('pg');
const fs = require('fs');
const OpenAI = require('openai');

/**
 * Process products from CSV Master List with authentic Cloudinary images
 * Uses your organized CSV file for accurate categorization and processing
 */

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function processCsvMasterList() {
  console.log('📋 Processing products from CSV Master List...\n');
  
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  await client.connect();
  
  const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
  
  try {
    // Read the CSV file
    const csvPath = '../attached_assets/Product_Master_List_1753318547800.csv';
    if (!fs.existsSync(csvPath)) {
      throw new Error('CSV Master List not found');
    }
    
    const csvContent = fs.readFileSync(csvPath, 'utf8');
    const lines = csvContent.trim().split('\n');
    const headers = lines[0].split(',');
    
    console.log(`📊 Found ${lines.length - 1} products in master list`);
    
    // Parse CSV data
    const products = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length >= 3) {
        products.push({
          fileName: values[0].trim(),
          productName: values[1].trim(),
          category: values[2].trim()
        });
      }
    }
    
    console.log(`✅ Parsed ${products.length} valid product entries`);
    
    // Category mapping from CSV to database format
    const categoryMapping = {
      'beauty-and-personal-care': 'beauty and personal care',
      'electronics': 'electronics',
      'home-and-kitchen': 'Home and Kitchen',
      'hot-deals': 'electronics' // Hot deals are typically electronics
    };
    
    // Group by category
    const categorizedProducts = {};
    products.forEach(product => {
      const dbCategory = categoryMapping[product.category] || product.category;
      if (!categorizedProducts[dbCategory]) {
        categorizedProducts[dbCategory] = [];
      }
      categorizedProducts[dbCategory].push(product);
    });
    
    console.log('\n📊 Products by category:');
    Object.entries(categorizedProducts).forEach(([category, items]) => {
      console.log(`   ${category}: ${items.length} products`);
    });
    
    // Get existing products to avoid duplicates
    const existingResult = await client.query('SELECT image FROM products');
    const existingUrls = new Set(existingResult.rows.map(row => row.image));
    
    let totalProcessed = 0;
    const maxPerCategory = 30; // Process up to 30 per category with updated names
    
    // Process each category
    for (const [category, categoryProducts] of Object.entries(categorizedProducts)) {
      console.log(`\n🎯 Processing ${category} category (${categoryProducts.length} products)...`);
      
      let processed = 0;
      const toProcess = categoryProducts.slice(0, maxPerCategory);
      
      for (const product of toProcess) {
        try {
          // Create Cloudinary URL
          const imageUrl = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/q_auto,f_auto/${product.fileName.replace('.png', '')}`;
          
          // Skip if already exists
          if (existingUrls.has(imageUrl)) {
            console.log(`   ⏭️ ${product.productName.substring(0, 40)}... - already exists`);
            continue;
          }
          
          console.log(`   🔍 Processing: ${product.productName.substring(0, 50)}...`);
          
          // Generate product data using AI with product name hint
          const productData = await generateProductFromName(product.productName, category, imageUrl);
          
          if (productData && productData.title && productData.price) {
            await insertProduct(client, productData, imageUrl, category);
            processed++;
            totalProcessed++;
            console.log(`     ✅ ${productData.title.substring(0, 40)}... - $${productData.price}`);
          } else {
            console.log(`     ⚠️ Invalid product data generated`);
          }
          
          // Rate limiting
          await new Promise(resolve => setTimeout(resolve, 2000));
          
        } catch (error) {
          console.log(`     ❌ ${error.message.substring(0, 50)}...`);
          
          if (error.message.includes('rate') || error.message.includes('429')) {
            console.log('     ⏸️ Rate limit reached, waiting...');
            await new Promise(resolve => setTimeout(resolve, 30000));
          }
        }
      }
      
      console.log(`   ✅ Processed ${processed} ${category} products`);
    }
    
    console.log(`\n🎉 Total processed: ${totalProcessed} authentic products!`);
    
    // Show final statistics
    const finalStats = await client.query(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category 
      ORDER BY count DESC
    `);
    
    console.log('\n📊 Updated catalog distribution:');
    finalStats.rows.forEach(row => {
      console.log(`   ${row.category}: ${row.count} products`);
    });
    
    const totalProducts = await client.query('SELECT COUNT(*) as count FROM products');
    const authenticCount = await client.query(`
      SELECT COUNT(*) as count 
      FROM products 
      WHERE image LIKE 'https://res.cloudinary.com/dzlunxbmd/image/upload/q_auto,f_auto/%'
    `);
    
    console.log(`\n📈 Final Results:`);
    console.log(`   Total products: ${totalProducts.rows[0].count}`);
    console.log(`   Authentic Cloudinary images: ${authenticCount.rows[0].count}`);
    console.log(`   Authenticity rate: ${Math.round((authenticCount.rows[0].count / totalProducts.rows[0].count) * 100)}%`);
    
  } catch (error) {
    console.error('💥 Error:', error.message);
  } finally {
    await client.end();
  }
}

async function generateProductFromName(productName, category, imageUrl) {
  try {
    // Extract key product features from the descriptive name
    const cleanName = productName.replace(/Product_photo_of_/g, '').replace(/_/g, ' ');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are creating an e-commerce product for the ${category} category. Using the product name "${cleanName}", create realistic product details. Return JSON with: title (commercial product name), description (compelling description), price (realistic market price), features (array of 6-8 key features), brand (realistic brand name), model (product model), rating (4.2-4.8), rating_count (150-600).`
        },
        {
          role: "user",
          content: `Create a commercial ${category} product based on: "${cleanName}". Make it realistic and appealing for e-commerce.`
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 400
    });

    return JSON.parse(response.choices[0].message.content);
    
  } catch (error) {
    throw new Error(`AI generation failed: ${error.message}`);
  }
}

async function insertProduct(client, productData, imageUrl, category) {
  // Ensure features is an array
  let features = productData.features || [];
  if (!Array.isArray(features)) {
    features = ['Premium quality', 'Professional grade', 'Reliable performance', 'Authentic design'];
  }
  
  // Validate pricing based on category
  let price = parseFloat(productData.price) || 49.99;
  const categoryPricing = {
    'electronics': [29.99, 299.99],
    'beauty and personal care': [15.99, 89.99],
    'Home and Kitchen': [19.99, 149.99]
  };
  
  const [min, max] = categoryPricing[category] || [29.99, 99.99];
  if (price < min || price > max) {
    price = min + Math.random() * (max - min);
    price = Math.round(price * 100) / 100;
  }

  await client.query(`
    INSERT INTO products (title, description, price, image, category, features, brand, model, rating, rating_count)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
  `, [
    productData.title.substring(0, 200),
    productData.description || `Premium ${category} product with authentic design and professional quality.`,
    price,
    imageUrl,
    category,
    features,
    productData.brand || 'Premium Brand',
    productData.model || 'Professional Series',
    Math.round((4.2 + Math.random() * 0.6) * 10) / 10,
    productData.rating_count || (150 + Math.floor(Math.random() * 450))
  ]);
}

if (require.main === module) {
  processCsvMasterList();
}

module.exports = { processCsvMasterList };
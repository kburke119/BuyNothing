const { v2: cloudinary } = require('cloudinary');
const { Pool } = require('@neondatabase/serverless');
const OpenAI = require('openai');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function updateProductNames() {
  console.log('🔧 Updating product names with AI-generated authentic titles...\n');
  
  try {
    const client = await pool.connect();
    
    // Get products with generic names that need updating
    const result = await client.query(`
      SELECT id, title, image, category, description 
      FROM products 
      WHERE title LIKE '%Classic Product%' OR title LIKE '%Premium%' OR title LIKE '%Quality%'
      ORDER BY id
      LIMIT 50
    `);
    
    console.log(`📋 Found ${result.rows.length} products with generic names to update\n`);
    
    let updatedCount = 0;
    
    for (const product of result.rows) {
      try {
        console.log(`🔍 Analyzing product ${product.id}: ${product.title}`);
        
        // Use AI to analyze the image and generate authentic product name
        const aiResponse = await openai.chat.completions.create({
          model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
          messages: [
            {
              role: "system",
              content: `You are a professional e-commerce product naming expert. Analyze the product image and generate an authentic, branded product name.
              
              Category: ${product.category}
              Current Description: ${product.description}
              
              Generate a JSON response with:
              - title: Professional branded product name in format "[Brand Name] [Product Description]"
              - brand: The brand name you created
              - description: Enhanced 2-3 sentence product description
              - features: Array of 6 specific product features
              
              Make it sound authentic and professional for an e-commerce site.`
            },
            {
              role: "user", 
              content: [
                {
                  type: "text",
                  text: `Create an authentic branded product name for this ${product.category} item.`
                },
                {
                  type: "image_url",
                  image_url: { url: product.image }
                }
              ]
            }
          ],
          response_format: { type: "json_object" },
          max_tokens: 600
        });
        
        const productData = JSON.parse(aiResponse.choices[0].message.content);
        
        // Update the product with new authentic details
        await client.query(`
          UPDATE products 
          SET title = $1, description = $2, features = $3
          WHERE id = $4
        `, [
          productData.title,
          productData.description,
          JSON.stringify(productData.features),
          product.id
        ]);
        
        updatedCount++;
        console.log(`✅ Updated: ${productData.title}`);
        
        // Rate limiting to respect API limits
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`❌ Error updating product ${product.id}: ${error.message}`);
      }
    }
    
    await client.release();
    
    console.log(`\n🎉 Successfully updated ${updatedCount} product names with authentic AI-generated titles!`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

updateProductNames();
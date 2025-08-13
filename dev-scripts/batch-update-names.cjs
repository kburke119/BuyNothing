const { Pool, neonConfig } = require('@neondatabase/serverless');
const ws = require('ws');
const OpenAI = require('openai');

// Configure WebSocket for Neon
neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function batchUpdateProductNames() {
  console.log('🚀 Batch updating ALL generic product names with AI-generated authentic titles...\n');
  
  try {
    const client = await pool.connect();
    
    // Get ALL products with generic patterns
    const result = await client.query(`
      SELECT id, title, image, category, description 
      FROM products 
      WHERE title LIKE '%Product%' 
         OR title LIKE '%Classic%' 
         OR title LIKE '%Premium%' 
         OR title LIKE '%Quality%' 
         OR title LIKE '%Elite%'
         OR title LIKE '%Modern%'
         OR title LIKE '%Advanced%'
         OR title LIKE '%TechPro%'
         OR title LIKE '%LifeStyle%'
         OR title LIKE '%Professional%'
         OR title LIKE '%Deluxe%'
         OR title LIKE '%Ultimate%'
         OR title LIKE '%Smart%'
         OR title LIKE '%Super%'
         OR title LIKE '%Master%'
         OR title LIKE '%Plus%'
         OR title LIKE '%Standard%'
      ORDER BY id
    `);
    
    console.log(`📋 Found ${result.rows.length} products with generic names to update\n`);
    
    let updatedCount = 0;
    const batchSize = 10;
    
    // Process in smaller batches to avoid timeouts
    for (let i = 0; i < result.rows.length; i += batchSize) {
      const batch = result.rows.slice(i, i + batchSize);
      
      console.log(`🔄 Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(result.rows.length/batchSize)}...`);
      
      for (const product of batch) {
        try {
          console.log(`🔍 Analyzing: ${product.title.substring(0, 50)}...`);
          
          // Generate creative brand names based on category
          const brandNames = {
            'mens clothing': ['StyleMaster', 'UrbanEdge', 'ClassicFit', 'ModernMan', 'TrendCore'],
            'womens clothing': ['ChicStyle', 'EleganceLine', 'FashionForward', 'GraceFul', 'ModaVibe'],
            'jewelry': ['LuxeGems', 'ElegantSpark', 'GoldenAura', 'PreciousLine', 'DiamondCraft'],
            'electronics': ['TechNova', 'DigitalPro', 'SmartCore', 'TechMaster', 'InnovateTech'],
            'toys and games': ['PlayMaster', 'FunCraft', 'JoyLand', 'GameOn', 'ToyTech'],
            'home and kitchen': ['HomeStyle', 'KitchenPro', 'ComfortCraft', 'LivingSpace', 'HomeEssence'],
            'beauty and personal care': ['GlowUp', 'BeautyPro', 'RadiantCare', 'PureLux', 'SkinEssence']
          };
          
          const categoryBrands = brandNames[product.category] || ['QualityChoice', 'PremiumLine', 'ClassicStyle'];
          const randomBrand = categoryBrands[Math.floor(Math.random() * categoryBrands.length)];
          
          // Use AI to analyze the image and generate authentic product name
          const aiResponse = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
              {
                role: "system",
                content: `Generate an authentic branded product name using the brand "${randomBrand}" for this ${product.category} item. 
                
                Create a JSON response with:
                - title: Format as "${randomBrand} [Specific Product Description]"
                - description: 2-3 sentences describing the product based on the image
                - features: Array of 6 specific features
                
                Make it professional and authentic for an e-commerce site.`
              },
              {
                role: "user", 
                content: [
                  {
                    type: "text",
                    text: `Create an authentic product name for this ${product.category} item using brand "${randomBrand}".`
                  },
                  {
                    type: "image_url",
                    image_url: { url: product.image }
                  }
                ]
              }
            ],
            response_format: { type: "json_object" },
            max_tokens: 400
          });
          
          const productData = JSON.parse(aiResponse.choices[0].message.content || "{}");
          
          if (productData.title && productData.description) {
            // Update the product with new authentic details
            await client.query(`
              UPDATE products 
              SET title = $1, description = $2, features = $3
              WHERE id = $4
            `, [
              productData.title,
              productData.description,
              JSON.stringify(productData.features || []),
              product.id
            ]);
            
            updatedCount++;
            console.log(`✅ Updated: ${productData.title}`);
          }
          
          // Short delay to respect API limits
          await new Promise(resolve => setTimeout(resolve, 800));
          
        } catch (error) {
          console.log(`❌ Error updating product ${product.id}: ${error.message}`);
        }
      }
      
      console.log(`📊 Batch complete. Updated ${updatedCount} products so far...\n`);
      
      // Longer pause between batches
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    await client.release();
    
    console.log(`\n🎉 Successfully updated ${updatedCount} products with authentic AI-generated titles!`);
    
    // Final verification
    const finalCheck = await client.query(`
      SELECT COUNT(*) as remaining 
      FROM products 
      WHERE title LIKE '%Product%' OR title LIKE '%Classic%' OR title LIKE '%Premium%'
    `);
    
    console.log(`📊 Remaining generic names: ${finalCheck.rows[0].remaining}`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

batchUpdateProductNames();
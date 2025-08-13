import OpenAI from 'openai';
import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

// Enhanced AI Processing with rate limiting, error handling, and retry logic
// Implements AI agent suggestions for robust pipeline management

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const sql = neon(process.env.DATABASE_URL!);

// Rate limiting configuration
const RATE_LIMIT = {
  REQUESTS_PER_MINUTE: 50, // Conservative limit for GPT-4 Vision
  BATCH_SIZE: 5, // Process in small batches
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 2000, // 2 seconds base delay
};

// Persistent processing log
const LOG_FILE = path.join(process.cwd(), 'ai-processing.log');

class EnhancedAIProcessor {
  private processed = 0;
  private failed = 0;
  private skipped = 0;
  private startTime = Date.now();
  private requestCount = 0;
  private lastRequestTime = 0;

  constructor() {
    this.log('🤖 Enhanced AI Processor initialized');
  }

  // Enhanced logging with file persistence
  private log(message: string, level: 'INFO' | 'ERROR' | 'WARN' = 'INFO') {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}`;
    
    console.log(logEntry);
    
    // Append to log file
    try {
      fs.appendFileSync(LOG_FILE, logEntry + '\n');
    } catch (error) {
      console.error('Failed to write to log file:', error);
    }
  }

  // Rate limiting implementation
  private async enforceRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minInterval = 60000 / RATE_LIMIT.REQUESTS_PER_MINUTE; // ms between requests

    if (timeSinceLastRequest < minInterval) {
      const delay = minInterval - timeSinceLastRequest;
      this.log(`⏳ Rate limiting: waiting ${delay}ms`);
      await this.delay(delay);
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  // Get products that need AI processing
  private async getProductsNeedingProcessing(limit: number = 20): Promise<any[]> {
    try {
      const products = await sql`
        SELECT id, title, image, category, cloudinary_public_id, processing_status
        FROM products 
        WHERE processing_status = 'pending'
           OR (processing_status = 'failed' AND processing_errors IS NOT NULL)
           OR (ai_processed_at IS NULL AND (
             title LIKE '%Product%' 
             OR title LIKE '%Device%'
             OR title LIKE '%Appliance%'
             OR title LIKE '%Item%'
             OR title LIKE '%Tool%'
             OR title LIKE '%Essential%'
             OR title LIKE '%Solution%'
           ))
        ORDER BY created_at ASC
        LIMIT ${limit}
      `;

      this.log(`📋 Found ${products.length} products needing AI processing`);
      return products;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.log(`❌ Error fetching products: ${errorMessage}`, 'ERROR');
      return [];
    }
  }

  // Enhanced AI processing with retry logic
  private async processProductWithAI(product: any, attempt: number = 1): Promise<boolean> {
    try {
      await this.enforceRateLimit();

      this.log(`🔍 Processing product ${product.id} (attempt ${attempt})`);

      const prompt = `Analyze this product image carefully and create authentic product details that EXACTLY match what you see.

CRITICAL REQUIREMENTS:
- The title MUST accurately describe the actual product shown in the image
- If you see a router/networking device, call it a "Wireless Router" NOT "Laptop"
- If you see a robot dog toy, call it "Robot Dog Toy" NOT "Collection"
- Be specific and descriptive based on the visual appearance
- Use simple, clear product names without fictional brand names
- Category context: ${product.category}

Generate:
1. A specific product title that matches the image (NO generic "Collection" or "Series")
2. A detailed description (2-3 sentences) that describes what's actually shown
3. 3-5 key features as an array based on visual elements
4. Keep brand as "Generic" 
5. A simple model name

Return ONLY a JSON object with this exact structure:
{
  "title": "Specific Product Name Based On Image",
  "description": "Detailed product description matching the visual...",
  "features": ["Feature 1", "Feature 2", "Feature 3"],
  "brand": "Generic",
  "model": "Standard"
}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: { url: product.image }
              }
            ]
          }
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from OpenAI');
      }

      // Parse AI response
      const aiData = JSON.parse(content.trim());
      
      // Validate required fields
      if (!aiData.title || !aiData.description || !aiData.features) {
        throw new Error('Missing required fields in AI response');
      }

      // Clean the AI-generated data before saving
      const cleanedData = this.cleanProductData(aiData);
      
      // Update product with AI-generated data
      await sql`
        UPDATE products 
        SET 
          title = ${cleanedData.title},
          description = ${cleanedData.description},
          detailed_description = ${cleanedData.description},
          features = ${cleanedData.features},
          brand = ${cleanedData.brand || 'Generic'},
          model = ${cleanedData.model || 'Standard'},
          ai_processed_at = NOW(),
          processing_status = 'ai_processed',
          processing_errors = NULL,
          updated_at = NOW()
        WHERE id = ${product.id}
      `;

      this.log(`✅ Successfully processed product ${product.id}: ${aiData.title}`);
      this.processed++;
      return true;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.log(`❌ Failed to process product ${product.id} (attempt ${attempt}): ${errorMessage}`, 'ERROR');

      // Retry logic
      if (attempt < RATE_LIMIT.RETRY_ATTEMPTS) {
        const delay = RATE_LIMIT.RETRY_DELAY * Math.pow(2, attempt - 1); // Exponential backoff
        this.log(`🔄 Retrying in ${delay}ms...`);
        await this.delay(delay);
        return this.processProductWithAI(product, attempt + 1);
      }

      // Mark as failed after all retries
      try {
        await sql`
          UPDATE products 
          SET 
            processing_status = 'failed',
            processing_errors = ${errorMessage},
            updated_at = NOW()
          WHERE id = ${product.id}
        `;
      } catch (updateError) {
        this.log(`❌ Failed to update error status for product ${product.id}`, 'ERROR');
      }

      this.failed++;
      return false;
    }
  }

  // Process products in batches
  private async processBatch(products: any[]): Promise<void> {
    this.log(`📦 Processing batch of ${products.length} products`);

    for (const product of products) {
      try {
        // Check if already processed
        if (product.processing_status === 'ai_processed' && product.ai_processed_at) {
          this.log(`⏭️ Skipping already processed product ${product.id}`);
          this.skipped++;
          continue;
        }

        await this.processProductWithAI(product);

        // Small delay between products in batch
        await this.delay(100);

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.log(`💥 Batch processing error for product ${product.id}: ${errorMessage}`, 'ERROR');
        this.failed++;
      }
    }
  }

  // Update processing statistics
  private async updateProcessingStats(): Promise<void> {
    try {
      const stats = {
        timestamp: new Date().toISOString(),
        processed: this.processed,
        failed: this.failed,
        skipped: this.skipped,
        duration: (Date.now() - this.startTime) / 1000,
        requestCount: this.requestCount
      };

      // Log to sync_state table
      await sql`
        INSERT INTO sync_state (
          last_sync_at, total_processed, total_skipped, total_errors, sync_log
        ) VALUES (
          NOW(), ${this.processed}, ${this.skipped}, ${this.failed}, 
          ${JSON.stringify(stats)}
        )
      `;

      this.log('📊 Processing statistics updated');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.log(`❌ Error updating processing stats: ${errorMessage}`, 'ERROR');
    }
  }

  // Product data cleaning function - applies all our quality rules
  private cleanProductData(data: any): any {
    let title = data.title || '';
    let description = data.description || '';
    
    // Remove branded names and make generic
    const brandedNames = [
      'SportElite', 'TechPro', 'LuxeStyle', 'AromaGlow', 'LuxeLash', 'VerdeGlow',
      'Aether', 'Lumina Luxe', 'KidScope', 'PlayChef', 'GlowFlex', 'TuscanCraft',
      'LuxeDesign', 'MarbleElegance', 'CozyLiving', 'Brevivo', 'AuraTech',
      'LumiSphere', 'LuxeAura', 'TechEase', 'DomesticCraft', 'UrbanCraft',
      'LuxeGems', 'LifeStyle'
    ];
    
    brandedNames.forEach(brand => {
      title = title.replace(new RegExp(brand, 'gi'), '');
      description = description.replace(new RegExp(brand, 'gi'), 'premium');
    });
    
    // Fix common typos and incomplete words
    const typoFixes = {
      'Bilding': 'Building',
      'Colorfl': 'Colorful', 
      'Bllet': 'Bullet',
      'Moistrizing': 'Moisturizing',
      'moistrizing': 'moisturizing',
      'Hyalronic': 'Hyaluronic',
      'Slfate': 'Sulfate',
      'Cbic': 'Cubic',
      'Std': 'Stud',
      'Chnky': 'Chunky',
      'Medim': 'Medium',
      'Genin': 'Genuine',
      'Aerodynami': 'Aerodynamic',
      'Handl': 'Handles',
      'Realisti': 'Realistic',
      'Miniatr': 'Miniatures',
      'whit ': 'white ',
      'desigend': 'designed',
      'qualit ': 'quality ',
      'perfomance': 'performance',
      'comfortabl': 'comfortable',
      'durabilit': 'durability',
      'reliabil': 'reliability',
      'rnning': 'running',
      'orang ': 'orange ',
      'blu ': 'blue ',
      'gre ': 'green ',
      'whi ': 'white ',
      'bla ': 'black ',
      'yell ': 'yellow ',
      'pin ': 'pink ',
      'pur ': 'purple ',
      'comfortablee': 'comfortable',
      'ingreendients': 'ingredients',
      'qualityy': 'quality',
      'materialls': 'materials',
      'constructionn': 'construction',
      'designn': 'design',
      'perfectt': 'perfect'
    };
    
    Object.entries(typoFixes).forEach(([typo, correct]) => {
      title = title.replace(new RegExp(typo, 'gi'), correct);
      description = description.replace(new RegExp(typo, 'gi'), correct);
    });
    
    // Remove trailing single letters and incomplete words
    title = title.replace(/\s+[A-Z]$/, ''); // Remove single capital letters at end
    title = title.replace(/\s+W$|Wit$|Wi$/, ''); // Remove common cutoffs
    
    // Fix common color cutoffs  
    title = title.replace(/\s+Ri$/, ''); // Remove incomplete "Ri"
    title = title.replace(/\s+Bl$/, ' Blue'); // Fix "Bl" to "Blue"  
    title = title.replace(/\s+Gr$/, ' Green'); // Fix "Gr" to "Green"
    title = title.replace(/\s+Br$/, ' Brown'); // Fix "Br" to "Brown"
    title = title.replace(/\s+Wh$/, ' White'); // Fix "Wh" to "White"
    title = title.replace(/\s+Ye$/, ' Yellow'); // Fix "Ye" to "Yellow"
    title = title.replace(/\s+Re$/, ' Red'); // Fix "Re" to "Red"
    title = title.replace(/\s+Pi$/, ' Pink'); // Fix "Pi" to "Pink"
    title = title.replace(/\s+Or$/, ' Orange'); // Fix "Or" to "Orange"
    title = title.replace(/\s+Pu$/, ' Purple'); // Fix "Pu" to "Purple"
    
    // Fix common material/style cutoffs
    title = title.replace(/\s+Brai$/, ' Braided'); // Fix "Brai" to "Braided"
    title = title.replace(/\s+Leath$/, ' Leather'); // Fix "Leath" to "Leather"
    
    // Clean up extra spaces and format properly
    title = title.replace(/\s+/g, ' ').trim();
    description = description.replace(/\s+/g, ' ').trim();
    
    // Remove redundant "Premium" or "Advanced" if already present
    if (title.includes('Premium') || title.includes('Advanced')) {
      title = title.replace(/^(Premium|Advanced)\s+/, '');
    }
    
    // Ensure title length is reasonable (15-45 characters)
    if (title.length > 45) {
      title = title.substring(0, 42) + '...';
    }
    
    // Fix duplicate words that can occur from replacements
    title = title.replace(/(\w+)\s+\1/gi, '$1'); // Remove duplicate words
    description = description.replace(/(\w+)\s+\1/gi, '$1'); // Remove duplicate words in description
    
    // Ensure description ends properly
    if (description && !description.endsWith('.') && !description.endsWith('!') && !description.endsWith('?')) {
      description = description + '.';
    }
    
    // Fix incomplete sentence endings
    description = description.replace(/\s+and\s*\.$/, ' and premium quality.');
    description = description.replace(/\s+for\s*\.$/, ' for everyday use.');
    description = description.replace(/\s+with\s*\.$/, ' with superior quality.');
    
    // Clean brand field - no branded names
    let brand = data.brand || 'Generic';
    brandedNames.forEach(brandName => {
      brand = brand.replace(new RegExp(brandName, 'gi'), 'Generic');
    });
    
    return {
      ...data,
      title,
      description,
      brand
    };
  }

  // Utility delay function
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Main processing method
  async processProducts(maxProducts: number = 50): Promise<void> {
    this.log('🚀 Starting enhanced AI processing...');

    try {
      // Get products needing processing
      const products = await this.getProductsNeedingProcessing(maxProducts);

      if (products.length === 0) {
        this.log('✅ No products need AI processing');
        return;
      }

      // Process in batches
      const batches = [];
      for (let i = 0; i < products.length; i += RATE_LIMIT.BATCH_SIZE) {
        batches.push(products.slice(i, i + RATE_LIMIT.BATCH_SIZE));
      }

      this.log(`📋 Processing ${products.length} products in ${batches.length} batches`);

      for (let i = 0; i < batches.length; i++) {
        this.log(`📦 Processing batch ${i + 1}/${batches.length}`);
        await this.processBatch(batches[i]);

        // Longer delay between batches
        if (i < batches.length - 1) {
          await this.delay(2000);
        }
      }

      // Update statistics
      await this.updateProcessingStats();

      const duration = ((Date.now() - this.startTime) / 1000).toFixed(2);
      this.log('🎉 AI processing completed!');
      this.log(`📊 Summary: ${this.processed} processed, ${this.skipped} skipped, ${this.failed} failed`);
      this.log(`⏱️ Duration: ${duration}s, API calls: ${this.requestCount}`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.log(`💥 AI processing failed: ${errorMessage}`, 'ERROR');
      throw error;
    }
  }

  // Get processing statistics
  async getProcessingStats(): Promise<any> {
    try {
      const stats = await sql`
        SELECT 
          COUNT(*) as total_products,
          COUNT(CASE WHEN processing_status = 'ai_processed' THEN 1 END) as processed_count,
          COUNT(CASE WHEN processing_status = 'pending' THEN 1 END) as pending_count,
          COUNT(CASE WHEN processing_status = 'failed' THEN 1 END) as failed_count
        FROM products
      `;

      return stats[0];
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.log(`❌ Error getting stats: ${errorMessage}`, 'ERROR');
      return null;
    }
  }
}

// Command line usage
async function main() {
  const maxProducts = parseInt(process.argv[2]) || 50;
  
  const processor = new EnhancedAIProcessor();
  
  // Show current stats
  const stats = await processor.getProcessingStats();
  if (stats) {
    console.log('\n📊 Current Processing Status:');
    console.log(`Total Products: ${stats.total_products}`);
    console.log(`AI Processed: ${stats.processed_count}`);
    console.log(`Pending: ${stats.pending_count}`);
    console.log(`Failed: ${stats.failed_count}\n`);
  }

  await processor.processProducts(maxProducts);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export default EnhancedAIProcessor;
const { v2: cloudinary } = require('cloudinary');
const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const path = require('path');

// Enhanced Cloudinary Sync with persistent tracking and rate limiting
// Implements AI agent suggestions for robust pipeline management

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const sql = neon(process.env.DATABASE_URL);

// Categories mapping for automatic categorization
const CATEGORY_FOLDERS = {
  'electronics': 'Electronics',
  'home-and-kitchen': 'Home & Kitchen',
  'mens-clothing': "Men's Clothing",
  'womens-clothing': "Women's Clothing",
  'beauty-and-personal-care': 'Beauty & Personal Care',
  'jewelry': 'Jewelry',
  'toys-and-games': 'Toys & Games'
};

// Persistent cache file for tracking processed items
const CACHE_FILE = path.join(__dirname, 'sync-cache.json');

class EnhancedCloudinarySync {
  constructor() {
    this.processed = 0;
    this.skipped = 0;
    this.errors = 0;
    this.logs = [];
    this.cache = this.loadCache();
  }

  // Load persistent cache to track processed items
  loadCache() {
    try {
      if (fs.existsSync(CACHE_FILE)) {
        const cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
        this.log(`📂 Loaded cache with ${Object.keys(cache).length} tracked items`);
        return cache;
      }
    } catch (error) {
      this.log(`⚠️ Error loading cache: ${error.message}`);
    }
    return {};
  }

  // Save cache to persist processing state
  saveCache() {
    try {
      fs.writeFileSync(CACHE_FILE, JSON.stringify(this.cache, null, 2));
      this.log(`💾 Cache saved with ${Object.keys(this.cache).length} items`);
    } catch (error) {
      this.log(`❌ Error saving cache: ${error.message}`);
    }
  }

  // Enhanced logging with timestamps
  log(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    this.logs.push(logEntry);
  }

  // Get last sync timestamp for incremental sync
  async getLastSyncTimestamp() {
    try {
      const result = await sql`
        SELECT cloudinary_last_modified 
        FROM sync_state 
        ORDER BY last_sync_at DESC 
        LIMIT 1
      `;
      
      if (result.length > 0 && result[0].cloudinary_last_modified) {
        return new Date(result[0].cloudinary_last_modified);
      }
    } catch (error) {
      this.log(`⚠️ Error getting last sync timestamp: ${error.message}`);
    }
    return null;
  }

  // Check if product already exists by Cloudinary public_id or etag
  async productExists(publicId, etag, imageUrl) {
    try {
      const result = await sql`
        SELECT id, cloudinary_etag, processing_status
        FROM products 
        WHERE cloudinary_public_id = ${publicId} 
           OR cloudinary_etag = ${etag}
           OR image = ${imageUrl}
      `;
      
      if (result.length > 0) {
        const product = result[0];
        // Check if etag changed (asset was updated)
        if (product.cloudinary_etag !== etag) {
          this.log(`🔄 Asset ${publicId} was updated (etag changed)`);
          return { exists: true, needsUpdate: true, productId: product.id };
        }
        return { exists: true, needsUpdate: false, productId: product.id };
      }
      
      return { exists: false, needsUpdate: false };
    } catch (error) {
      this.log(`❌ Error checking product existence: ${error.message}`);
      return { exists: false, needsUpdate: false };
    }
  }

  // Fetch images from Cloudinary with optional timestamp filtering
  async fetchCloudinaryImages(lastSyncTime = null) {
    this.log('🔍 Fetching images from Cloudinary...');
    const allImages = [];
    
    for (const [folderName, categoryName] of Object.entries(CATEGORY_FOLDERS)) {
      try {
        this.log(`📁 Processing folder: ${folderName}`);
        
        const searchOptions = {
          type: 'upload',
          prefix: `justbuynothing/${folderName}/`,
          max_results: 500,
          resource_type: 'image'
        };

        // Add timestamp filter for incremental sync
        if (lastSyncTime) {
          searchOptions.created_at = `>${lastSyncTime.toISOString()}`;
        }

        const result = await cloudinary.search
          .expression(`folder:justbuynothing/${folderName}`)
          .with_field('tags')
          .with_field('context')
          .with_field('metadata')
          .max_results(500)
          .execute();

        for (const resource of result.resources) {
          // Skip if already in cache and not modified
          const cacheKey = `${resource.public_id}:${resource.etag}`;
          if (this.cache[cacheKey] && !lastSyncTime) {
            this.log(`⏭️ Skipping cached item: ${resource.public_id}`);
            this.skipped++;
            continue;
          }

          allImages.push({
            publicId: resource.public_id,
            url: resource.secure_url,
            etag: resource.etag,
            createdAt: resource.created_at,
            updatedAt: resource.updated_at || resource.created_at,
            category: categoryName,
            folder: folderName,
            width: resource.width,
            height: resource.height,
            format: resource.format,
            bytes: resource.bytes
          });
        }

        this.log(`✅ Found ${result.resources.length} images in ${folderName}`);
        
        // Rate limiting between folder requests
        await this.delay(100);
        
      } catch (error) {
        this.log(`❌ Error fetching from folder ${folderName}: ${error.message}`);
        this.errors++;
      }
    }

    this.log(`📊 Total images found: ${allImages.length}`);
    return allImages;
  }

  // Create product with enhanced tracking
  async createProduct(imageData) {
    try {
      const productData = {
        title: this.generateProductName(imageData.category),
        price: this.generatePrice(imageData.category),
        description: `High-quality ${imageData.category.toLowerCase()} product`,
        category: imageData.category,
        image: imageData.url,
        rating: (Math.random() * 2 + 3).toFixed(1), // 3.0-5.0 rating
        ratingCount: Math.floor(Math.random() * 500) + 50,
        // Enhanced Cloudinary tracking
        cloudinaryPublicId: imageData.publicId,
        cloudinaryEtag: imageData.etag,
        cloudinaryCreatedAt: new Date(imageData.createdAt),
        cloudinaryUpdatedAt: new Date(imageData.updatedAt),
        processingStatus: 'pending'
      };

      const result = await sql`
        INSERT INTO products (
          title, price, description, category, image, rating, rating_count,
          cloudinary_public_id, cloudinary_etag, cloudinary_created_at, 
          cloudinary_updated_at, processing_status
        ) VALUES (
          ${productData.title}, ${productData.price}, ${productData.description},
          ${productData.category}, ${productData.image}, ${productData.rating}, 
          ${productData.ratingCount}, ${productData.cloudinaryPublicId},
          ${productData.cloudinaryEtag}, ${productData.cloudinaryCreatedAt},
          ${productData.cloudinaryUpdatedAt}, ${productData.processingStatus}
        ) RETURNING id
      `;

      const productId = result[0].id;
      
      // Add to cache
      const cacheKey = `${imageData.publicId}:${imageData.etag}`;
      this.cache[cacheKey] = {
        productId,
        processedAt: new Date().toISOString(),
        status: 'created'
      };

      this.log(`✅ Created product ID ${productId}: ${productData.title}`);
      this.processed++;
      
      return productId;

    } catch (error) {
      this.log(`❌ Error creating product for ${imageData.publicId}: ${error.message}`);
      this.errors++;
      return null;
    }
  }

  // Update existing product if Cloudinary asset changed
  async updateProduct(productId, imageData) {
    try {
      await sql`
        UPDATE products 
        SET 
          image = ${imageData.url},
          cloudinary_etag = ${imageData.etag},
          cloudinary_updated_at = ${new Date(imageData.updatedAt)},
          updated_at = NOW()
        WHERE id = ${productId}
      `;

      const cacheKey = `${imageData.publicId}:${imageData.etag}`;
      this.cache[cacheKey] = {
        productId,
        processedAt: new Date().toISOString(),
        status: 'updated'
      };

      this.log(`🔄 Updated product ID ${productId} with new asset version`);
      this.processed++;

    } catch (error) {
      this.log(`❌ Error updating product ${productId}: ${error.message}`);
      this.errors++;
    }
  }

  // Generate realistic product names
  generateProductName(category) {
    const names = {
      'Electronics': ['TechCore Device', 'ProMax Gadget', 'UltraSync Tool', 'PowerEdge Unit'],
      'Home & Kitchen': ['KitchenPro Appliance', 'HomeMax Solution', 'ChefMaster Tool', 'LivingSpace Essential'],
      "Men's Clothing": ['StyleMax Apparel', 'UrbanFit Wear', 'ClassicMen Item', 'ActiveGear Piece'],
      "Women's Clothing": ['ElegantStyle Piece', 'FashionForward Item', 'ChicMode Apparel', 'TrendSetter Wear'],
      'Beauty & Personal Care': ['BeautyPro Product', 'GlowMax Essential', 'SkinCare Solution', 'WellnessPlus Item'],
      'Jewelry': ['LuxeGems Piece', 'ElegantCraft Jewelry', 'FineCraft Accessory', 'PreciousStyle Item'],
      'Toys & Games': ['PlayMax Toy', 'FunTime Game', 'KidsJoy Product', 'ActivePlay Item']
    };
    
    const categoryNames = names[category] || ['Premium Product'];
    return categoryNames[Math.floor(Math.random() * categoryNames.length)];
  }

  // Generate category-appropriate pricing
  generatePrice(category) {
    const priceRanges = {
      'Electronics': [29.99, 299.99],
      'Home & Kitchen': [19.99, 149.99],
      "Men's Clothing": [24.99, 89.99],
      "Women's Clothing": [19.99, 79.99],
      'Beauty & Personal Care': [9.99, 49.99],
      'Jewelry': [39.99, 199.99],
      'Toys & Games': [14.99, 69.99]
    };
    
    const [min, max] = priceRanges[category] || [19.99, 99.99];
    return (Math.random() * (max - min) + min).toFixed(2);
  }

  // Update sync state in database
  async updateSyncState() {
    try {
      const syncLog = {
        timestamp: new Date().toISOString(),
        processed: this.processed,
        skipped: this.skipped,
        errors: this.errors,
        logs: this.logs.slice(-10) // Keep last 10 log entries
      };

      await sql`
        INSERT INTO sync_state (
          last_sync_at, total_processed, total_skipped, total_errors,
          sync_log, cloudinary_last_modified
        ) VALUES (
          NOW(), ${this.processed}, ${this.skipped}, ${this.errors},
          ${JSON.stringify(syncLog)}, NOW()
        )
      `;

      this.log('📊 Sync state updated in database');

    } catch (error) {
      this.log(`❌ Error updating sync state: ${error.message}`);
    }
  }

  // Simple delay utility for rate limiting
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Main sync process
  async sync(incrementalSync = true) {
    const startTime = Date.now();
    this.log('🚀 Starting enhanced Cloudinary sync...');

    try {
      // Get last sync timestamp for incremental sync
      const lastSyncTime = incrementalSync ? await this.getLastSyncTimestamp() : null;
      
      if (lastSyncTime) {
        this.log(`📅 Incremental sync from: ${lastSyncTime.toISOString()}`);
      } else {
        this.log('📅 Full sync (no previous timestamp found)');
      }

      // Fetch images from Cloudinary
      const images = await this.fetchCloudinaryImages(lastSyncTime);

      if (images.length === 0) {
        this.log('✅ No new images to process');
        return;
      }

      // Process each image with rate limiting
      for (let i = 0; i < images.length; i++) {
        const imageData = images[i];
        
        try {
          // Check if product exists
          const existCheck = await this.productExists(
            imageData.publicId, 
            imageData.etag, 
            imageData.url
          );

          if (existCheck.exists && !existCheck.needsUpdate) {
            this.log(`⏭️ Skipping existing product: ${imageData.publicId}`);
            this.skipped++;
            continue;
          }

          if (existCheck.needsUpdate) {
            await this.updateProduct(existCheck.productId, imageData);
          } else {
            await this.createProduct(imageData);
          }

          // Rate limiting: delay between processing items
          if (i < images.length - 1) {
            await this.delay(50); // Small delay to avoid overwhelming the database
          }

        } catch (error) {
          this.log(`❌ Error processing ${imageData.publicId}: ${error.message}`);
          this.errors++;
        }
      }

      // Save cache and update sync state
      this.saveCache();
      await this.updateSyncState();

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      
      this.log('🎉 Sync completed!');
      this.log(`📊 Summary: ${this.processed} processed, ${this.skipped} skipped, ${this.errors} errors`);
      this.log(`⏱️ Duration: ${duration}s`);

    } catch (error) {
      this.log(`💥 Sync failed: ${error.message}`);
      throw error;
    }
  }
}

// Command line usage
async function main() {
  const incrementalSync = !process.argv.includes('--full');
  
  const syncer = new EnhancedCloudinarySync();
  await syncer.sync(incrementalSync);
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = EnhancedCloudinarySync;
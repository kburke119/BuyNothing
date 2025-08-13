#!/usr/bin/env node
/**
 * Advanced Product Repricing System
 * 
 * Features:
 * - Category-aware pricing with realistic ranges
 * - Psychological pricing (.99, .95, .00 endings)
 * - Log-normal distribution for natural price spread
 * - Clearance items with higher discounts
 * - Respects price-locked products
 * - Dry-run and category targeting
 * - Consistent repricing using pricing seeds
 */

const { neon } = require('@neondatabase/serverless');

// Category-based pricing configuration
const CATEGORY_CONFIG = {
  'electronics': {
    msrpRange: [29, 499],
    discountRange: [10, 30],
    clearanceDiscount: [30, 50],
    premiumChance: 0.15 // 15% chance for .00 endings
  },
  'home and kitchen': {
    msrpRange: [9, 199],
    discountRange: [10, 25],
    clearanceDiscount: [25, 45],
    premiumChance: 0.12
  },
  'mens clothing': {
    msrpRange: [12, 129],
    discountRange: [15, 35],
    clearanceDiscount: [30, 60],
    premiumChance: 0.08
  },
  'womens clothing': {
    msrpRange: [12, 149],
    discountRange: [15, 35],
    clearanceDiscount: [30, 60],
    premiumChance: 0.10
  },
  'beauty and personal care': {
    msrpRange: [5, 79],
    discountRange: [10, 25],
    clearanceDiscount: [25, 50],
    premiumChance: 0.20
  },
  'jewelry': {
    msrpRange: [15, 299],
    discountRange: [15, 40],
    clearanceDiscount: [35, 60],
    premiumChance: 0.25
  },
  'toys and games': {
    msrpRange: [5, 149],
    discountRange: [10, 30],
    clearanceDiscount: [25, 55],
    premiumChance: 0.10
  }
};

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    dryRun: false,
    categories: null,
    help: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg === '--dry' || arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg.startsWith('--cat=')) {
      const catString = arg.split('=')[1];
      options.categories = catString.split(',').map(c => c.trim().toLowerCase());
    } else if (arg === '--cat' && i + 1 < args.length) {
      const catString = args[i + 1];
      options.categories = catString.split(',').map(c => c.trim().toLowerCase());
      i++; // Skip next argument
    }
  }

  return options;
}

// Seeded random number generator for consistent results
class SeededRandom {
  constructor(seed) {
    this.seed = seed % 2147483647;
    if (this.seed <= 0) this.seed += 2147483646;
  }

  next() {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }

  // Log-normal distribution for more realistic price spreads
  logNormal(mu = 0, sigma = 1) {
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.exp(mu + sigma * z0);
  }

  uniform(min, max) {
    return min + this.next() * (max - min);
  }

  choice(array) {
    return array[Math.floor(this.next() * array.length)];
  }
}

// Apply psychological pricing
function applyCharmPricing(price, premiumChance, rng) {
  const rand = rng.next();
  
  if (rand < premiumChance) {
    // Premium pricing - round to .00
    return Math.round(price);
  } else if (rand < 0.9) {
    // 75% chance for .99 or .95 endings
    const basePrice = Math.floor(price);
    return rng.next() < 0.7 ? basePrice + 0.99 : basePrice + 0.95;
  } else {
    // 10% chance for other "charm" endings
    const basePrice = Math.floor(price);
    const endings = [0.49, 0.89, 0.79];
    return basePrice + rng.choice(endings);
  }
}

// Generate MSRP using log-normal distribution within category range
function generateMSRP(category, rng) {
  const config = CATEGORY_CONFIG[category.toLowerCase()];
  if (!config) {
    console.warn(`Unknown category: ${category}, using default range`);
    return rng.uniform(10, 100);
  }

  const [min, max] = config.msrpRange;
  
  // Use log-normal for more realistic distribution (more products at lower prices)
  const logMin = Math.log(min);
  const logMax = Math.log(max);
  const mu = (logMin + logMax) / 2;
  const sigma = (logMax - logMin) / 4; // Adjust spread
  
  let price = rng.logNormal(mu, sigma);
  
  // Clamp to range
  price = Math.max(min, Math.min(max, price));
  
  return price;
}

// Calculate sale price with discount
function calculateSalePrice(msrp, category, isClearance, rng) {
  const config = CATEGORY_CONFIG[category.toLowerCase()];
  if (!config) {
    return msrp * 0.8; // Default 20% discount
  }

  let discountRange;
  if (isClearance) {
    discountRange = config.clearanceDiscount;
  } else {
    discountRange = config.discountRange;
  }

  const [minDiscount, maxDiscount] = discountRange;
  const discountPercent = rng.uniform(minDiscount, maxDiscount);
  const salePrice = msrp * (1 - discountPercent / 100);

  // Apply charm pricing
  const charmedPrice = applyCharmPricing(salePrice, config.premiumChance, rng);
  
  // Ensure minimum price and sale < msrp
  return Math.max(3.00, Math.min(charmedPrice, msrp - 0.01));
}

// Reprice a single product
function repriceProduct(product) {
  const rng = new SeededRandom(product.pricing_seed || product.id);
  
  // Determine if this should be clearance (10% chance)
  const isClearance = rng.next() < 0.1;
  
  // Generate new MSRP
  const newMSRP = generateMSRP(product.category, rng);
  
  // Calculate sale price
  const newSalePrice = calculateSalePrice(newMSRP, product.category, isClearance, rng);
  
  return {
    id: product.id,
    oldPrice: parseFloat(product.price || 0),
    oldMSRP: parseFloat(product.msrp || 0),
    oldSalePrice: parseFloat(product.sale_price || 0),
    newMSRP: Math.round(newMSRP * 100) / 100,
    newSalePrice: Math.round(newSalePrice * 100) / 100,
    clearance: isClearance,
    category: product.category,
    title: product.title
  };
}

// Validate pricing
function validatePricing(pricing) {
  const errors = [];
  
  if (pricing.newSalePrice >= pricing.newMSRP) {
    errors.push('Sale price >= MSRP');
  }
  
  if (pricing.newSalePrice < 3.00) {
    errors.push('Sale price below $3.00 minimum');
  }
  
  if (pricing.newMSRP > 1000) {
    errors.push('MSRP seems unusually high');
  }
  
  return errors;
}

// Display help
function showHelp() {
  console.log(`
Advanced Product Repricing System

Usage:
  node dev-scripts/reprice.cjs [options]

Options:
  --dry, --dry-run          Show what would be changed without applying
  --cat="Category1,Category2"  Target specific categories only
  --help, -h               Show this help message

Examples:
  # Dry run for all categories
  node dev-scripts/reprice.cjs --dry

  # Apply pricing for all categories
  node dev-scripts/reprice.cjs

  # Only reprice Electronics and Toys
  node dev-scripts/reprice.cjs --cat="Electronics,Toys & Games"

  # Dry run for specific categories
  node dev-scripts/reprice.cjs --dry --cat="Home & Kitchen,Beauty & Personal Care"

Categories:
  - Electronics
  - Home & Kitchen  
  - Men's Clothing
  - Women's Clothing
  - Beauty & Personal Care
  - Jewelry
  - Toys & Games
`);
}

// Main repricing function
async function reprice() {
  const options = parseArgs();
  
  if (options.help) {
    showHelp();
    return;
  }

  const sql = neon(process.env.DATABASE_URL);
  
  console.log('🔄 Advanced Product Repricing System');
  console.log('=====================================');
  
  if (options.dryRun) {
    console.log('🔍 DRY RUN MODE - No changes will be applied');
  }
  
  if (options.categories) {
    console.log(`📂 Targeting categories: ${options.categories.join(', ')}`);
  }
  
  console.log('');

  try {
    // Build category filter
    let categoryFilter = '';
    let queryParams = [];
    
    if (options.categories) {
      const placeholders = options.categories.map((_, i) => `$${i + 1}`).join(', ');
      categoryFilter = `AND LOWER(category) IN (${placeholders})`;
      queryParams = options.categories;
    }

    // Fetch products that aren't price-locked
    const query = `
      SELECT id, title, price, msrp, sale_price, category, pricing_seed, clearance, price_locked
      FROM products 
      WHERE price_locked = false OR price_locked IS NULL
      ${categoryFilter}
      ORDER BY category, id
    `;
    
    const products = await sql(query, queryParams);
    
    console.log(`📦 Found ${products.length} products to reprice`);
    
    if (products.length === 0) {
      console.log('✅ No products found matching criteria');
      return;
    }

    const changes = [];
    const errors = [];
    const categoryStats = {};

    // Process each product
    for (const product of products) {
      try {
        const pricing = repriceProduct(product);
        const validationErrors = validatePricing(pricing);
        
        if (validationErrors.length > 0) {
          errors.push({
            product: product.title,
            errors: validationErrors
          });
          continue;
        }
        
        changes.push(pricing);
        
        // Track category statistics
        if (!categoryStats[pricing.category]) {
          categoryStats[pricing.category] = {
            count: 0,
            avgMSRP: 0,
            avgSalePrice: 0,
            clearanceCount: 0
          };
        }
        
        const stats = categoryStats[pricing.category];
        stats.count++;
        stats.avgMSRP += pricing.newMSRP;
        stats.avgSalePrice += pricing.newSalePrice;
        if (pricing.clearance) stats.clearanceCount++;
        
      } catch (error) {
        errors.push({
          product: product.title,
          errors: [`Processing error: ${error.message}`]
        });
      }
    }

    // Calculate category averages
    Object.keys(categoryStats).forEach(category => {
      const stats = categoryStats[category];
      stats.avgMSRP = (stats.avgMSRP / stats.count).toFixed(2);
      stats.avgSalePrice = (stats.avgSalePrice / stats.count).toFixed(2);
    });

    console.log('\n📊 Category Statistics:');
    console.log('========================');
    Object.entries(categoryStats).forEach(([category, stats]) => {
      const clearancePct = ((stats.clearanceCount / stats.count) * 100).toFixed(1);
      console.log(`${category}:`);
      console.log(`  Products: ${stats.count}`);
      console.log(`  Avg MSRP: $${stats.avgMSRP}`);
      console.log(`  Avg Sale: $${stats.avgSalePrice}`);
      console.log(`  Clearance: ${stats.clearanceCount} (${clearancePct}%)`);
      console.log('');
    });

    if (errors.length > 0) {
      console.log('⚠️  Validation Errors:');
      console.log('====================');
      errors.forEach(error => {
        console.log(`${error.product}: ${error.errors.join(', ')}`);
      });
      console.log('');
    }

    if (options.dryRun) {
      console.log('📋 Sample Changes (first 10):');
      console.log('==============================');
      changes.slice(0, 10).forEach(change => {
        const discount = ((1 - change.newSalePrice / change.newMSRP) * 100).toFixed(1);
        console.log(`${change.title.substring(0, 50)}...`);
        console.log(`  MSRP: $${change.oldMSRP} → $${change.newMSRP}`);
        console.log(`  Sale: $${change.oldSalePrice} → $${change.newSalePrice} (${discount}% off)`);
        console.log(`  ${change.clearance ? '🔥 CLEARANCE' : '💰 Regular'} | ${change.category}`);
        console.log('');
      });
      
      console.log(`📊 Total changes: ${changes.length} products`);
      console.log('💡 Run without --dry to apply changes');
      return;
    }

    // Apply changes in batches
    console.log('💾 Applying pricing changes...');
    const batchSize = 50;
    let updated = 0;

    for (let i = 0; i < changes.length; i += batchSize) {
      const batch = changes.slice(i, i + batchSize);
      
      const updateQuery = `
        UPDATE products 
        SET 
          msrp = $2,
          sale_price = $3,
          clearance = $4,
          price = $3,
          updated_at = NOW()
        WHERE id = $1
      `;
      
      for (const change of batch) {
        await sql(updateQuery, [
          change.id,
          change.newMSRP,
          change.newSalePrice,
          change.clearance
        ]);
        updated++;
      }
      
      console.log(`  Processed ${Math.min(i + batchSize, changes.length)}/${changes.length} products`);
    }

    console.log('');
    console.log('✅ Repricing Complete!');
    console.log('======================');
    console.log(`📦 Products updated: ${updated}`);
    console.log(`⚠️  Validation errors: ${errors.length}`);
    console.log(`📂 Categories processed: ${Object.keys(categoryStats).length}`);
    
    if (updated > 0) {
      console.log('');
      console.log('💡 Frontend will now show MSRP vs Sale Price pricing');
      console.log('💡 Clearance items are marked for special display');
    }

  } catch (error) {
    console.error('❌ Error during repricing:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  reprice().catch(console.error);
}

module.exports = { reprice, CATEGORY_CONFIG };
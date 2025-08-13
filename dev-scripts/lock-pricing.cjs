#!/usr/bin/env node
/**
 * Lock Pricing Utility
 * 
 * Allows manual control over product pricing by setting price_locked = true
 * for specific products to prevent the re-pricer from changing them.
 */

const { neon } = require('@neondatabase/serverless');

function showHelp() {
  console.log(`
Lock Pricing Utility

Usage:
  node dev-scripts/lock-pricing.cjs [command] [options]

Commands:
  lock <product_id>     Lock a specific product from repricing
  unlock <product_id>   Unlock a product for repricing
  list                  List all price-locked products
  bulk-lock <ids>       Lock multiple products (comma-separated IDs)

Examples:
  # Lock a specific product
  node dev-scripts/lock-pricing.cjs lock 1234

  # Unlock a product
  node dev-scripts/lock-pricing.cjs unlock 1234

  # Lock multiple products
  node dev-scripts/lock-pricing.cjs bulk-lock 1234,5678,9012

  # List all locked products
  node dev-scripts/lock-pricing.cjs list
`);
}

async function lockProduct(productId) {
  const sql = neon(process.env.DATABASE_URL);
  
  try {
    const result = await sql(`
      UPDATE products 
      SET price_locked = true 
      WHERE id = $1 
      RETURNING id, title, price_locked
    `, [productId]);

    if (result.length === 0) {
      console.log(`❌ Product ${productId} not found`);
      return;
    }

    console.log(`🔒 Locked product: ${result[0].title} (ID: ${productId})`);
  } catch (error) {
    console.error('❌ Error locking product:', error.message);
  }
}

async function unlockProduct(productId) {
  const sql = neon(process.env.DATABASE_URL);
  
  try {
    const result = await sql(`
      UPDATE products 
      SET price_locked = false 
      WHERE id = $1 
      RETURNING id, title, price_locked
    `, [productId]);

    if (result.length === 0) {
      console.log(`❌ Product ${productId} not found`);
      return;
    }

    console.log(`🔓 Unlocked product: ${result[0].title} (ID: ${productId})`);
  } catch (error) {
    console.error('❌ Error unlocking product:', error.message);
  }
}

async function listLockedProducts() {
  const sql = neon(process.env.DATABASE_URL);
  
  try {
    const products = await sql(`
      SELECT id, title, category, price, msrp, sale_price 
      FROM products 
      WHERE price_locked = true 
      ORDER BY category, title
    `);

    if (products.length === 0) {
      console.log('📭 No price-locked products found');
      return;
    }

    console.log(`🔒 Price-Locked Products (${products.length} total):`);
    console.log('='.repeat(80));
    
    let currentCategory = '';
    products.forEach(product => {
      if (product.category !== currentCategory) {
        currentCategory = product.category;
        console.log(`\n📂 ${currentCategory.toUpperCase()}`);
      }
      
      console.log(`  ${product.id.toString().padEnd(6)} | ${product.title.substring(0, 50).padEnd(52)} | $${product.sale_price || product.price}`);
    });
  } catch (error) {
    console.error('❌ Error listing products:', error.message);
  }
}

async function bulkLockProducts(productIds) {
  const sql = neon(process.env.DATABASE_URL);
  
  try {
    const ids = productIds.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
    
    if (ids.length === 0) {
      console.log('❌ No valid product IDs provided');
      return;
    }

    const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
    const result = await sql(`
      UPDATE products 
      SET price_locked = true 
      WHERE id IN (${placeholders}) 
      RETURNING id, title
    `, ids);

    console.log(`🔒 Locked ${result.length} products:`);
    result.forEach(product => {
      console.log(`  ${product.id}: ${product.title}`);
    });
  } catch (error) {
    console.error('❌ Error bulk locking products:', error.message);
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    showHelp();
    return;
  }

  const command = args[0];
  const value = args[1];

  switch (command) {
    case 'lock':
      if (!value) {
        console.log('❌ Product ID required');
        showHelp();
        return;
      }
      await lockProduct(parseInt(value));
      break;
      
    case 'unlock':
      if (!value) {
        console.log('❌ Product ID required');
        showHelp();
        return;
      }
      await unlockProduct(parseInt(value));
      break;
      
    case 'list':
      await listLockedProducts();
      break;
      
    case 'bulk-lock':
      if (!value) {
        console.log('❌ Product IDs required (comma-separated)');
        showHelp();
        return;
      }
      await bulkLockProducts(value);
      break;
      
    default:
      console.log(`❌ Unknown command: ${command}`);
      showHelp();
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { lockProduct, unlockProduct, listLockedProducts, bulkLockProducts };
// server/update-product-names.ts
import { db } from "./db";
import { products, type Product } from "@shared/schema";
import { eq } from "drizzle-orm";
import { generateSafeProductName } from "./lib/naming";

function isGeneric(title?: string) {
  return !!(title && /^(classic|premium|basic|standard|sample|demo)/i.test(title.trim()));
}

async function processProduct(p: Product) {
  if (!isGeneric(p.title)) return;

  const seedKey = String(p.id);         // or your cloudinary public_id if you store it
  const imageUrl = p.image;             // pass if it's a Cloudinary URL
  const category = p.category;

  const { name, source } = await generateSafeProductName({
    imageUrl, category, currentTitle: p.title ?? "", seedKey
  });

  if (name && name !== p.title) {
    await db.update(products).set({ title: name }).where(eq(products.id, p.id));
    console.log(`✔ Updated #${p.id} → "${name}" (${source})`);
  }
}

async function updateGenericProductNames() {
  console.log('🔧 Updating generic product names with brand-safe AI generation...\n');
  
  try {
    // Get products with generic names
    const allProducts = await db.select().from(products);
    const genericProducts = allProducts.filter(p => isGeneric(p.title));
    
    console.log(`📋 Found ${genericProducts.length} products with generic names to update\n`);
    
    let updatedCount = 0;
    
    for (const product of genericProducts) {
      try {
        console.log(`🔍 Processing product ${product.id}: ${product.title}`);
        
        await processProduct(product);
        updatedCount++;
        
        // Rate limiting to respect API limits
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`❌ Error updating product ${product.id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    
    console.log(`\n🎉 Successfully updated ${updatedCount} product names with brand-safe titles!`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

updateGenericProductNames().catch(console.error);
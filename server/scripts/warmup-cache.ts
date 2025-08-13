import fetch from "node-fetch";
import { db } from "../db";
import { products } from "@shared/schema";

const SIZES = [384, 640, 1024];
const BASE_URL = process.env.SITE_URL || "http://localhost:5000";

(async () => {
  console.log("Warming up image cache...");
  
  // Get top 100 most popular products (or first 100)
  const rows = await db.select().from(products).limit(100);
  console.log(`Warming cache for ${rows.length} products...`);
  
  let processed = 0;
  let errors = 0;
  
  for (const product of rows) {
    try {
      console.log(`Warming cache for product ${product.id}: ${product.title}`);
      
      // Warm up all sizes
      for (const size of SIZES) {
        const url = `${BASE_URL}/i/p/${product.id}?w=${size}&fmt=webp&q=72`;
        const response = await fetch(url);
        
        if (!response.ok) {
          console.error(`Failed to warm ${url}: ${response.status}`);
          errors++;
        }
      }
      
      processed++;
      
      if (processed % 10 === 0) {
        console.log(`Progress: ${processed}/${rows.length} products warmed`);
      }
      
    } catch (error) {
      console.error(`Error warming cache for product ${product.id}:`, error);
      errors++;
    }
  }
  
  console.log(`\nCache warmup complete!`);
  console.log(`- Products processed: ${processed}`);
  console.log(`- Errors: ${errors}`);
  console.log(`- Total derivatives created: ${processed * SIZES.length}`);
})();
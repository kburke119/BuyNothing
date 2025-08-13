import fs from "fs";
import path from "path";
import sharp from "sharp";
import fetch from "node-fetch";
import { db } from "../db";
import { products } from "@shared/schema";
import { eq } from "drizzle-orm";
import { IMAGE_ALLOWED_WIDTHS } from "../rotation/config";

const PUBLIC_DIR = path.join(process.cwd(), "public", "images");

(async () => {
  console.log("Starting derivatives prebuild process...");
  
  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }
  
  // Get only active products for prebuilding
  const activeProducts = await db
    .select()
    .from(products)
    .where(eq(products.isActive, true));
    
  console.log(`Processing ${activeProducts.length} active products...`);
  
  let processed = 0;
  let skipped = 0;
  let errors = 0;
  
  for (const product of activeProducts) {
    try {
      const productDir = path.join(PUBLIC_DIR, String(product.id));
      
      // Skip if already processed (all sizes exist)
      if (fs.existsSync(productDir)) {
        const existingFiles = fs.readdirSync(productDir);
        const expectedFiles = IMAGE_ALLOWED_WIDTHS.map(w => `${w}.webp`);
        if (expectedFiles.every(file => existingFiles.includes(file))) {
          skipped++;
          continue;
        }
      }
      
      if (!fs.existsSync(productDir)) {
        fs.mkdirSync(productDir, { recursive: true });
      }

      console.log(`Processing product ${product.id}: ${product.title}`);
      
      const response = await fetch(product.image);
      if (!response.ok) {
        console.error(`Failed to fetch image for product ${product.id}: ${response.status}`);
        errors++;
        continue;
      }
      
      const imageBuffer = Buffer.from(await response.arrayBuffer());

      // Generate derivatives for all allowed widths
      for (const width of IMAGE_ALLOWED_WIDTHS) {
        const outputPath = path.join(productDir, `${width}.webp`);
        if (fs.existsSync(outputPath)) continue; // Skip if already exists
        
        const optimizedBuffer = await sharp(imageBuffer)
          .resize({ width })
          .webp({ quality: 72 })
          .toBuffer();
          
        fs.writeFileSync(outputPath, optimizedBuffer);
      }
      
      processed++;
      
      if (processed % 25 === 0) {
        console.log(`Progress: ${processed} processed, ${skipped} skipped, ${errors} errors`);
      }
      
    } catch (error) {
      console.error(`Error processing product ${product.id}:`, error);
      errors++;
    }
  }
  
  console.log(`\n=== Prebuild Complete ===`);
  console.log(`Processed: ${processed}`);
  console.log(`Skipped: ${skipped}`);
  console.log(`Errors: ${errors}`);
  console.log(`Total active products: ${activeProducts.length}`);
  console.log(`Derivatives per product: ${IMAGE_ALLOWED_WIDTHS.length}`);
  console.log(`Total derivatives created: ${processed * IMAGE_ALLOWED_WIDTHS.length}`);
})();
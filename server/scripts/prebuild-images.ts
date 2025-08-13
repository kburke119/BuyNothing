import fs from "fs";
import path from "path";
import sharp from "sharp";
import fetch from "node-fetch";
import { db } from "../db";
import { products } from "@shared/schema";

const SIZES = [384, 640, 1024];
const PUBLIC_DIR = path.join(process.cwd(), "public", "images");

(async () => {
  console.log("Starting image prebuild process...");
  
  if (!fs.existsSync(PUBLIC_DIR)) {
    fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  }
  
  const rows = await db.select().from(products);
  console.log(`Processing ${rows.length} products...`);
  
  let processed = 0;
  let skipped = 0;
  let errors = 0;
  
  for (const p of rows) {
    try {
      const dir = path.join(PUBLIC_DIR, String(p.id));
      
      // Skip if already processed
      if (fs.existsSync(dir) && fs.readdirSync(dir).length >= SIZES.length) {
        skipped++;
        continue;
      }
      
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      console.log(`Processing product ${p.id}: ${p.title}`);
      
      const r = await fetch(p.image);
      if (!r.ok) {
        console.error(`Failed to fetch image for product ${p.id}: ${r.status}`);
        errors++;
        continue;
      }
      
      const buf = Buffer.from(await r.arrayBuffer());

      for (const w of SIZES) {
        const outputPath = path.join(dir, `${w}.webp`);
        if (fs.existsSync(outputPath)) continue; // Skip if already exists
        
        const out = await sharp(buf)
          .resize({ width: w })
          .webp({ quality: 72 })
          .toBuffer();
          
        fs.writeFileSync(outputPath, out);
      }
      
      processed++;
      
      if (processed % 50 === 0) {
        console.log(`Progress: ${processed} processed, ${skipped} skipped, ${errors} errors`);
      }
      
    } catch (error) {
      console.error(`Error processing product ${p.id}:`, error);
      errors++;
    }
  }
  
  console.log(`\nPrebuild complete!`);
  console.log(`- Processed: ${processed}`);
  console.log(`- Skipped: ${skipped}`);
  console.log(`- Errors: ${errors}`);
  console.log(`- Total products: ${rows.length}`);
})();
import OpenAI from "openai";
import { db } from "./db";
import { products } from "@shared/schema";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function analyzeImageAndGenerateProduct(imagePath: string, category: string) {
  try {
    console.log(`🔍 Analyzing: ${path.basename(imagePath)}`);
    
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { 
              type: "text", 
              text: `Analyze this ${category} product image and create an authentic product listing. Generate JSON with: title (brand + product name), description, features (array of 6 items), detailedDescription, price (number only), subcategory, rating (4.0-5.0), ratingCount (100-2000). Base everything on what you see in the image.`
            },
            {
              type: "image_url",
              image_url: { url: `data:image/png;base64,${base64Image}` }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
    });

    const productData = JSON.parse(response.choices[0].message.content || "{}");
    const fileName = path.basename(imagePath);
    const webImagePath = `/midjourney-images/${category.replace(/\s+/g, '-').replace(/'/g, '')}/${fileName}`;
    
    // Ensure price is clean
    const cleanPrice = productData.price?.toString().replace(/[$,\s]/g, '') || "50.00";
    
    await db.insert(products).values({
      title: productData.title,
      price: cleanPrice,
      description: productData.description,
      category: category,
      subcategory: productData.subcategory || "general",
      image: webImagePath,
      rating: productData.rating?.toString() || "4.5",
      ratingCount: productData.ratingCount || 500,
      features: productData.features || [],
      detailedDescription: productData.detailedDescription || productData.description,
    });

    console.log(`✅ ${productData.title} - $${cleanPrice}`);
    return true;
    
  } catch (error) {
    console.error(`❌ Error:`, error instanceof Error ? error.message : String(error));
    return false;
  }
}

async function completeAllCategories() {
  console.log("🚀 Completing all category image analysis...");
  
  // Continue processing men's clothing (some already done)
  const mensFolder = "midjourney-images/mens-clothing";
  const mensImages = fs.readdirSync(mensFolder).filter(f => f.endsWith('.png')).slice(3, 15); // Skip first 3 already processed
  
  console.log(`\n🔄 Completing men's clothing: ${mensImages.length} remaining images`);
  
  for (const imageFile of mensImages) {
    const imagePath = path.join(mensFolder, imageFile);
    await analyzeImageAndGenerateProduct(imagePath, "men's clothing");
    await new Promise(resolve => setTimeout(resolve, 800));
  }
  
  // Process women's clothing if we have images
  const womensFolder = "midjourney-images/womens-clothing";
  if (fs.existsSync(womensFolder)) {
    const womensImages = fs.readdirSync(womensFolder).filter(f => f.endsWith('.png')).slice(0, 10);
    
    if (womensImages.length > 0) {
      console.log(`\n🔄 Processing women's clothing: ${womensImages.length} images`);
      
      // Clear existing women's clothing
      await db.delete(products).where(eq(products.category, "women's clothing"));
      
      for (const imageFile of womensImages) {
        const imagePath = path.join(womensFolder, imageFile);
        await analyzeImageAndGenerateProduct(imagePath, "women's clothing");
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }
  
  // Process beauty if we have images
  const beautyFolder = "midjourney-images/beauty-and-personal-care";
  if (fs.existsSync(beautyFolder)) {
    const beautyImages = fs.readdirSync(beautyFolder).filter(f => f.endsWith('.png')).slice(0, 10);
    
    if (beautyImages.length > 0) {
      console.log(`\n🔄 Processing beauty & personal care: ${beautyImages.length} images`);
      
      // Clear existing beauty products
      await db.delete(products).where(eq(products.category, "beauty and personal care"));
      
      for (const imageFile of beautyImages) {
        const imagePath = path.join(beautyFolder, imageFile);
        await analyzeImageAndGenerateProduct(imagePath, "beauty and personal care");
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  }
  
  console.log("\n🎉 All image analysis complete!");
  
  // Show final summary
  const summary = await db.selectDistinct().from(products);
  const categories = Array.from(new Set(summary.map(p => p.category)));
  
  console.log("\n📊 Final Product Count Summary:");
  for (const cat of categories) {
    const count = summary.filter(p => p.category === cat).length;
    console.log(`${cat}: ${count} products`);
  }
}

completeAllCategories().catch(console.error);
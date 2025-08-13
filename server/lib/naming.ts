// server/lib/naming.ts
import crypto from "crypto";
import type { Product } from "@shared/schema";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

// Keep this conservative; expand slowly as needed.
const BANNED = [
  "apple","samsung","nike","adidas","sony","lg","microsoft","google","amazon",
  "coca-cola","pepsi","north face","under armour","gucci","prada","dior","chanel",
  "dyson","canon","nikon","levis","huawei","xiaomi","nintendo","playstation","xbox"
];

function isBrandSafe(name: string) {
  const n = name.toLowerCase();
  return !BANNED.some(b => n.includes(b));
}

const ADJECTIVES = [
  "Cozy","Cedar","Urban","Wildwood","Willow","Suncrest","Silverleaf","Oakridge","Harbor","Summit",
  "Lumen","Cascade","Granite","Velvet","Cobalt","Amber","Sierra","Ridge","Aurora","Ember"
];

const CATEGORY_NOUNS: Record<string, string[]> = {
  electronics: ["Headphones","Speaker","Smart Light","Sound Bar","Action Cam","Bluetooth Hub","Wireless Charger"],
  "home-and-kitchen": ["Mug","Blanket","Vase","Glass Set","Bakeware","Cutting Board","Table Lamp","Throw Pillow"],
  "mens-clothing": ["Hoodie","Tee","Jacket","Joggers","Windbreaker","Button-Down","Henley"],
  "womens-clothing": ["Cardigan","Top","Blouse","Dress","Wrap","Pullover","Leggings"],
  "beauty-and-personal-care": ["Serum","Moisturizer","Cleansing Balm","Face Oil","Lip Tint","Hair Mask"],
  jewelry: ["Pendant","Necklace","Hoop Earrings","Bracelet","Ring","Studs"],
  "toys-and-games": ["Puzzle","Stacking Blocks","Board Game","Plush","Figure","Starter Kit"],
  default: ["Pack","Set","Kit","Bundle","Case","Organizer","Caddy"],
};

function seededRandom(seedStr: string) {
  const hash = crypto.createHash("sha256").update(seedStr).digest();
  let x = hash.readUInt32BE(0);
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function fallbackName(category: string, seed: string) {
  const rand = seededRandom(seed);
  const adj = ADJECTIVES[Math.floor(rand() * ADJECTIVES.length)];
  const list = CATEGORY_NOUNS[category] ?? CATEGORY_NOUNS.default;
  const noun = list[Math.floor(rand() * list.length)];
  const suffixes = ["Collection","Series","Line"];
  const addSuffix = rand() < 0.25;
  const base = `${adj} ${noun}`;
  return addSuffix ? `${base} ${suffixes[Math.floor(rand() * suffixes.length)]}` : base;
}

const SYSTEM_PROMPT = `
You name products for a store. Rules:
- Create a short, appealing FAKE product name (<= 4 words).
- Absolutely NO existing brands, trademarks, celebrities, or copyrighted names.
- Use generic, store-friendly language only (e.g., "Cozy Ridge Blanket", "Willow Glass Vase", "Suncrest Hiking Pack").
- No model numbers or random strings.
- Title case, no quotes, no emojis, no extra text. Return ONLY the name.
`;

type GenOpts = {
  imageUrl?: string;
  category?: string;
  currentTitle?: string;
  seedKey: string; // stable: product.id or cloudinary public_id
};

export async function generateSafeProductName(
  opts: GenOpts
): Promise<{ name: string; source: "ai" | "fallback" | "kept" }> {
  const { category = "default", currentTitle = "", imageUrl, seedKey } = opts;

  // If current title is already non-generic and safe, keep it.
  const looksGeneric = /^(classic|premium|basic|standard|sample|demo)/i.test(currentTitle.trim());
  if (!looksGeneric && currentTitle && isBrandSafe(currentTitle)) {
    return { name: currentTitle, source: "kept" };
  }

  // Try AI (2 attempts); tighten if first fails the brand filter
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const userContent: any[] = [
        { type: "text", text: `Category: ${category}. Generate a fake, brand-safe, store-friendly product name now.` },
      ];
      if (imageUrl) userContent.push({ type: "image_url", image_url: { url: imageUrl } });

      const resp = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT + (attempt === 1 ? "\nBe extra strict about avoiding brands." : "") },
          { role: "user", content: userContent as any },
        ],
        temperature: 0.6,
        max_tokens: 16,
      });

      const raw = (resp.choices?.[0]?.message?.content ?? "").trim();
      const name = raw.replace(/^["'""]+|["'""]+$/g, "").split("\n")[0].replace(/\.+$/, "");
      if (name && isBrandSafe(name) && name.split(" ").length <= 5) {
        return { name, source: "ai" };
      }
    } catch {
      // fall through
    }
  }

  // Stable, category-aware fallback
  return { name: fallbackName(category.toLowerCase(), seedKey), source: "fallback" };
}
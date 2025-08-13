// server/image-proxy.ts
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import fetch from "node-fetch";
import { db } from "./db";
import { products } from "@shared/schema";
import { eq } from "drizzle-orm";

const CACHE_DIR = path.join(process.cwd(), "image-cache");
if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

import { IMAGE_ALLOWED_WIDTHS, IMAGE_DEFAULT_FMT, IMAGE_DEFAULT_Q } from "./rotation/config";

// Handy sizes for srcset (tune as needed)
const ALLOWED_WIDTHS = IMAGE_ALLOWED_WIDTHS;

function hash(input: string) {
  return crypto.createHash("sha1").update(input).digest("hex");
}

export async function imageProxy(req: Request, res: Response) {
  try {
    // Option A: by product id (recommended)
    //   /i/p/:id?w=640&fmt=webp&q=72
    // Option B: by url (fallback)
    //   /i/u?src=<encoded>&w=640&fmt=webp&q=72
    const isByProduct = req.params.mode === "p";
    let sourceUrl = "";

    if (isByProduct) {
      const id = Number(req.params.id);
      if (!id) return res.status(400).send("Missing product id");
      const [product] = await db.select().from(products).where(eq(products.id, id));
      if (!product) return res.status(404).send("Product not found");
      sourceUrl = product.image;
    } else {
      sourceUrl = String(req.query.src || "");
      if (!sourceUrl) return res.status(400).send("Missing src");
    }

    const width = Math.max(
      1,
      Number(req.query.w || 640)
    );
    // snap to our allowed widths to avoid infinite variants
    const targetWidth =
      ALLOWED_WIDTHS.find((w) => w >= width) ?? ALLOWED_WIDTHS[ALLOWED_WIDTHS.length - 1];

    const quality = Math.min(95, Math.max(40, Number(req.query.q || IMAGE_DEFAULT_Q)));
    const fmt = String(req.query.fmt || IMAGE_DEFAULT_FMT); // webp or avif or jpeg

    const cacheKey = hash(`${sourceUrl}|w=${targetWidth}|q=${quality}|fmt=${fmt}`);
    const cachedPath = path.join(CACHE_DIR, `${cacheKey}.${fmt}`);

    // Serve from cache if present
    if (fs.existsSync(cachedPath)) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.setHeader("Content-Type", `image/${fmt}`);
      return fs.createReadStream(cachedPath).pipe(res);
    }

    // Fetch original once
    const r = await fetch(sourceUrl);
    if (!r.ok) return res.status(502).send("Upstream image fetch failed");
    const buf = Buffer.from(await r.arrayBuffer());

    // Transform & cache
    let pipeline = sharp(buf).resize({ width: targetWidth });
    if (fmt === "webp") pipeline = pipeline.webp({ quality });
    else if (fmt === "avif") pipeline = pipeline.avif({ quality });
    else pipeline = pipeline.jpeg({ quality, mozjpeg: true });

    const out = await pipeline.toBuffer();
    fs.writeFileSync(cachedPath, out);

    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Content-Type", `image/${fmt}`);
    res.send(out);
  } catch (err) {
    console.error("imageProxy error:", err);
    res.status(500).send("Image proxy error");
  }
}
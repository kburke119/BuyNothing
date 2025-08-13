import { db } from "../db";
import { products } from "@shared/schema";
import { eq, sql, and, lt, isNull, or, inArray, notInArray } from "drizzle-orm";
import { CORE_SET_SIZE, ALWAYS_ACTIVE_IDS, ROTATION_STRATEGY } from "./config";

export interface RotationResult {
  activated: number;
  deactivated: number;
  totalActive: number;
  totalProducts: number;
  alwaysActiveCount: number;
}

export async function rotateCoreSet(): Promise<RotationResult> {
  console.log(`Starting core set rotation with size: ${CORE_SET_SIZE}`);
  
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  
  // Always keep specified IDs active
  if (ALWAYS_ACTIVE_IDS.length > 0) {
    await db
      .update(products)
      .set({ isActive: true, lastRotatedAt: now })
      .where(inArray(products.id, ALWAYS_ACTIVE_IDS));
  }
  
  // Count current active products
  const [{ activeCount }] = await db
    .select({ activeCount: sql<number>`count(*)` })
    .from(products)
    .where(eq(products.isActive, true));
  
  const [{ totalCount }] = await db
    .select({ totalCount: sql<number>`count(*)` })
    .from(products);
  
  let activated = 0;
  let deactivated = 0;
  
  // If we have too many active, deactivate extras
  if (activeCount > CORE_SET_SIZE) {
    const excessCount = activeCount - CORE_SET_SIZE;
    
    // Get candidates to deactivate (exclude always active)
    const deactivateCandidates = await db
      .select({ id: products.id })
      .from(products)
      .where(
        and(
          eq(products.isActive, true),
          ALWAYS_ACTIVE_IDS.length > 0 ? 
            notInArray(products.id, ALWAYS_ACTIVE_IDS) : 
            sql`true`
        )
      )
      .orderBy(sql`RANDOM()`)
      .limit(excessCount);
    
    if (deactivateCandidates.length > 0) {
      const idsToDeactivate = deactivateCandidates.map(p => p.id);
      await db
        .update(products)
        .set({ isActive: false })
        .where(inArray(products.id, idsToDeactivate));
      
      deactivated = deactivateCandidates.length;
    }
  }
  
  // If we have too few active, activate more
  const currentActive = activeCount - deactivated;
  if (currentActive < CORE_SET_SIZE) {
    const neededCount = CORE_SET_SIZE - currentActive;
    
    // Strategy for selecting new products
    let activateCandidates;
    
    if (ROTATION_STRATEGY === "weighted") {
      // Prefer products that haven't been rotated recently or never
      activateCandidates = await db
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            eq(products.isActive, false),
            or(
              isNull(products.lastRotatedAt),
              lt(products.lastRotatedAt, sevenDaysAgo)
            )
          )
        )
        .orderBy(sql`RANDOM()`)
        .limit(neededCount);
    } else {
      // Random selection from all inactive
      activateCandidates = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.isActive, false))
        .orderBy(sql`RANDOM()`)
        .limit(neededCount);
    }
    
    if (activateCandidates.length > 0) {
      const idsToActivate = activateCandidates.map(p => p.id);
      await db
        .update(products)
        .set({ isActive: true, lastRotatedAt: now })
        .where(inArray(products.id, idsToActivate));
      
      activated = activateCandidates.length;
    }
  }
  
  // Final count verification
  const [{ finalActiveCount }] = await db
    .select({ finalActiveCount: sql<number>`count(*)` })
    .from(products)
    .where(eq(products.isActive, true));
  
  const result: RotationResult = {
    activated,
    deactivated,
    totalActive: finalActiveCount,
    totalProducts: totalCount,
    alwaysActiveCount: ALWAYS_ACTIVE_IDS.length
  };
  
  console.log('Rotation complete:', result);
  return result;
}
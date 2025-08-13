import { pgTable, text, serial, integer, boolean, decimal, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(), // Legacy price field (kept for compatibility)
  msrp: decimal("msrp", { precision: 10, scale: 2 }), // Original/compare-at price
  salePrice: decimal("sale_price", { precision: 10, scale: 2 }), // Current price used across UI
  priceLocked: boolean("price_locked").default(false), // Skip this product in re-pricer
  clearance: boolean("clearance").default(false), // Clearance flag for higher discounts
  pricingSeed: integer("pricing_seed"), // For consistent repricing based on product.id
  description: text("description"),
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  image: text("image").notNull(),
  rating: decimal("rating", { precision: 3, scale: 2 }),
  ratingCount: integer("rating_count"),
  features: text("features").array(),
  detailedDescription: text("detailed_description"),
  midjourneyPrompt: text("midjourney_prompt"), // For AI image generation
  brand: text("brand"),
  model: text("model"),
  // Enhanced Cloudinary tracking fields
  cloudinaryPublicId: text("cloudinary_public_id").unique(), // Track Cloudinary asset ID
  cloudinaryEtag: text("cloudinary_etag"), // Track asset version/changes
  cloudinaryCreatedAt: timestamp("cloudinary_created_at"), // When uploaded to Cloudinary
  cloudinaryUpdatedAt: timestamp("cloudinary_updated_at"), // Last modified in Cloudinary
  aiProcessedAt: timestamp("ai_processed_at"), // When AI enhancement was completed
  processingStatus: text("processing_status").default("pending"), // pending, ai_processed, failed
  processingErrors: text("processing_errors"), // Store any errors for retry
  // Rotation system fields
  isActive: boolean("is_active").default(false), // Only active products shown in storefront
  lastRotatedAt: timestamp("last_rotated_at"), // When this product was last activated
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull().default(1),
  userId: text("user_id").notNull().default("guest"),
  customPrice: decimal("custom_price", { precision: 10, scale: 2 }), // For clearance pricing
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  userId: text("user_id"), // nullable for guest orders
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("confirmed"),
  // Guest checkout fields
  isGuest: boolean("is_guest").default(false),
  guestEmail: text("guest_email"),
  guestDisplayName: text("guest_display_name"),
  sessionId: text("session_id"),
  conversionToken: text("conversion_token"),
  conversionTokenExpiry: timestamp("conversion_token_expiry"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  title: text("title").notNull(),
  image: text("image").notNull(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  customerName: text("customer_name").notNull(),
  rating: integer("rating").notNull(),
  title: text("title").notNull(),
  comment: text("comment").notNull(),
  verified: boolean("verified").default(false),
  helpful: integer("helpful").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Pipeline sync tracking table for persistent state management
export const syncState = pgTable("sync_state", {
  id: serial("id").primaryKey(),
  lastSyncAt: timestamp("last_sync_at").defaultNow(),
  totalProcessed: integer("total_processed").default(0),
  totalSkipped: integer("total_skipped").default(0),
  totalErrors: integer("total_errors").default(0),
  syncLog: text("sync_log"), // JSON log of last sync
  cloudinaryLastModified: timestamp("cloudinary_last_modified"), // Track incremental sync
});

// Reward definitions (anti-consumption tasks)
export const rewards = pgTable("rewards", {
  id: serial("id").primaryKey(),
  task: text("task").notNull(),
  reward: integer("reward").notNull(), // value in cents
  description: text("description"),
  category: text("category").default("general"),
});

// Track which rewards a user has completed
export const userRewards = pgTable("user_rewards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  rewardId: integer("reward_id").notNull().references(() => rewards.id),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  totalMoneySaved: decimal("total_money_saved", { precision: 10, scale: 2 }).default("0.00"),
  currentStreak: integer("current_streak").default(0),
  longestStreak: integer("longest_streak").default(0),
  lastVisitDate: date("last_visit_date"),
  joinDate: timestamp("join_date").defaultNow(),
  totalVisits: integer("total_visits").default(0),
  creditBalance: decimal("credit_balance", { precision: 10, scale: 2 }).notNull().default("1000.00"),
  lastSpinAt: timestamp("last_spin_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sessionToken: text("session_token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const savingsEvents = pgTable("savings_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  eventType: text("event_type").notNull(), // 'cart_abandoned', 'checkout_prevented', 'extension_interrupt'
  amountSaved: decimal("amount_saved", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProductSchema = createInsertSchema(products);
export const insertCartItemSchema = createInsertSchema(cartItems);
export const insertOrderSchema = createInsertSchema(orders);
export const insertOrderItemSchema = createInsertSchema(orderItems);
export const insertReviewSchema = createInsertSchema(reviews);
export const insertRewardSchema = createInsertSchema(rewards);
export const insertUserRewardSchema = createInsertSchema(userRewards).omit({ id: true, completedAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserSessionSchema = createInsertSchema(userSessions).omit({ id: true, createdAt: true });
export const insertSavingsEventSchema = createInsertSchema(savingsEvents).omit({ id: true, createdAt: true });

export type Product = typeof products.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type User = typeof users.$inferSelect;
export type Reward = typeof rewards.$inferSelect;
export type UserReward = typeof userRewards.$inferSelect;
export type UserSession = typeof userSessions.$inferSelect;
export type SavingsEvent = typeof savingsEvents.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertCartItem = z.infer<typeof insertCartItemSchema>;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertReward = z.infer<typeof insertRewardSchema>;
export type InsertUserReward = z.infer<typeof insertUserRewardSchema>;
export type InsertUserSession = z.infer<typeof insertUserSessionSchema>;
export type InsertSavingsEvent = z.infer<typeof insertSavingsEventSchema>;

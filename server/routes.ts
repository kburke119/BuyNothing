import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCartItemSchema, insertOrderSchema, insertOrderItemSchema, reviews, insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { imageProxy } from "./image-proxy";

import { eq, and, gte, ne, sql } from "drizzle-orm";
import { db } from "./db";
import { products, orders } from "@shared/schema";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const JWT_SECRET: string = (() => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable must be set — refusing to start with a default secret");
  }
  return secret;
})();

// Simple in-memory rate limiting for guest checkout
const guestCheckoutRateLimit = new Map<string, number>();

// Middleware to extract user from JWT token
const authenticateToken = async (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
    const user = await storage.getUserById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, username, password, firstName, lastName } = req.body;
      
      // Validate input
      if (!email || !username || !password) {
        return res.status(400).json({ error: "Email, username, and password are required" });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User with this email already exists" });
      }
      
      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }
      
      // Create user
      const user = await storage.createUser({
        email,
        username,
        password,
        firstName,
        lastName,
      });
      
      // Generate JWT token
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      
      // Don't send password in response
      const { password: _, ...userWithoutPassword } = user;
      
      res.status(201).json({
        user: userWithoutPassword,
        token,
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }
      
      // Verify user credentials
      const user = await storage.verifyPassword(email, password);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      
      // Generate JWT token
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      
      // Don't send password in response
      const { password: _, ...userWithoutPassword } = user;
      
      res.json({
        user: userWithoutPassword,
        token,
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Failed to login" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const { password: _, ...userWithoutPassword } = req.user;
      res.json(userWithoutPassword);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/auth/logout", authenticateToken, async (req: any, res) => {
    try {
      // In a more sophisticated setup, you'd blacklist the token
      // For now, we'll just respond with success
      res.json({ message: "Logged out successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to logout" });
    }
  });

  app.post("/api/auth/visit", authenticateToken, async (req: any, res) => {
    try {
      const updatedUser = await storage.updateUserVisit(req.user.id);
      if (updatedUser) {
        const { password: _, ...userWithoutPassword } = updatedUser;
        res.json(userWithoutPassword);
      } else {
        res.status(404).json({ error: "User not found" });
      }
    } catch (error) {
      console.error("Visit update error:", error);
      res.status(500).json({ error: "Failed to update visit" });
    }
  });

  // Add savings event (for when user abandons cart or is interrupted by extension)
  app.post("/api/auth/savings", authenticateToken, async (req: any, res) => {
    try {
      const { eventType, amountSaved, description } = req.body;
      
      if (!eventType || !amountSaved) {
        return res.status(400).json({ error: "Event type and amount saved are required" });
      }
      
      const savingsEvent = await storage.addSavingsEvent({
        userId: req.user.id,
        eventType,
        amountSaved: amountSaved.toString(),
        description,
      });
      
      res.json(savingsEvent);
    } catch (error) {
      console.error("Savings event error:", error);
      res.status(500).json({ error: "Failed to record savings event" });
    }
  });

  // Get user's savings events
  app.get("/api/auth/savings", authenticateToken, async (req: any, res) => {
    try {
      const events = await storage.getUserSavingsEvents(req.user.id);
      res.json(events);
    } catch (error) {
      console.error("Fetch savings events error:", error);
      res.status(500).json({ error: "Failed to fetch savings events" });
    }
  });

  // Spinning wheel bonus - once per day with Temu-style weighted prizes
  const SPIN_PRIZES = [
    { amount: 100, weight: 40 }, // Most common (40%)
    { amount: 250, weight: 30 }, // Common (30%)
    { amount: 500, weight: 20 }, // Uncommon (20%)
    { amount: 750, weight: 7 },  // Rare (7%)
    { amount: 1000, weight: 3 }  // Very rare (3%)
  ];

  function weightedPick() {
    const total = SPIN_PRIZES.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * total;
    for (const p of SPIN_PRIZES) { 
      if ((r -= p.weight) <= 0) return p.amount; 
    }
    return 100; // Fallback
  }

  app.post("/api/spin", authenticateToken, async (req: any, res) => {
    try {
      const user = req.user;

      // Check if user has already spun today
      const lastSpin = user.lastSpinAt ? new Date(user.lastSpinAt) : null;
      const now = new Date();
      
      if (lastSpin && lastSpin.toDateString() === now.toDateString()) {
        return res.status(429).json({ error: "Spin already used today" });
      }

      // Pick a weighted reward (Temu-style: lower amounts more common)
      const reward = weightedPick();

      // Update user balance and lastSpinAt
      const currentBalance = parseFloat(user.creditBalance || "0");
      const newBalance = (currentBalance + reward).toFixed(2);
      
      const updatedUser = await storage.updateUser(user.id, {
        creditBalance: newBalance,
        lastSpinAt: now,
      });

      res.json({ 
        reward: reward, 
        balance: updatedUser?.creditBalance || newBalance,
        message: `Congratulations! You won ${reward} NoBucks!`
      });
    } catch (error) {
      console.error("Spin error:", error);
      res.status(500).json({ error: "Failed to process spin" });
    }
  });

  // Check spin eligibility
  app.get("/api/spin/eligibility", authenticateToken, async (req: any, res) => {
    try {
      const user = req.user;
      const lastSpin = user.lastSpinAt ? new Date(user.lastSpinAt) : null;
      const now = new Date();
      
      const canSpin = !lastSpin || lastSpin.toDateString() !== now.toDateString();
      
      res.json({ 
        canSpin,
        lastSpinAt: lastSpin,
        message: canSpin ? "Ready to spin!" : "Come back tomorrow for another spin!"
      });
    } catch (error) {
      console.error("Spin eligibility error:", error);
      res.status(500).json({ error: "Failed to check spin eligibility" });
    }
  });

  // Get authentic products from Cloudinary collection
  app.get("/api/products", async (req, res) => {
    try {
      const { SHOW_ALL_PRODUCTS } = await import("./rotation/config");
      console.log(`[${process.env.NODE_ENV}] Fetching products, SHOW_ALL_PRODUCTS:`, SHOW_ALL_PRODUCTS);
      
      const products = await storage.getProducts();
      console.log(`[${process.env.NODE_ENV}] Raw products from storage:`, products.length);
      
      // Note: storage.getProducts() already filters for active products
      // So we only need additional filtering if SHOW_ALL_PRODUCTS is true
      let filteredProducts = products;
      if (SHOW_ALL_PRODUCTS) {
        // Get ALL products if override is set
        const { products } = await import("@shared/schema");
        filteredProducts = await db.select().from(products);
        console.log(`[${process.env.NODE_ENV}] SHOW_ALL_PRODUCTS enabled, total products:`, filteredProducts.length);
      }
      
      // Apply search filter if provided
      if (req.query.search) {
        const searchTerm = (req.query.search as string).toLowerCase();
        filteredProducts = filteredProducts.filter(product => 
          product.title.toLowerCase().includes(searchTerm) ||
          product.description?.toLowerCase().includes(searchTerm) ||
          product.category.toLowerCase().includes(searchTerm)
        );
        console.log(`[${process.env.NODE_ENV}] Search filtered to:`, filteredProducts.length);
      }
      
      console.log(`[${process.env.NODE_ENV}] Final products returned:`, filteredProducts.length);
      res.json(filteredProducts);
    } catch (error) {
      console.error(`[${process.env.NODE_ENV}] Error fetching products:`, error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // Get Hot Deals products - MUST come before /:id route
  app.get("/api/products/hot-deals", async (req, res) => {
    try {
      console.log("Fetching random hot deals...");
      // Get 4 random high-rated products from different categories
      const randomDeals = await db
        .select()
        .from(products)
        .where(and(
          gte(sql`CAST(${products.rating} AS NUMERIC)`, 4.0),
          ne(products.category, 'Hot Deals')
        ))
        .orderBy(sql`RANDOM()`)
        .limit(4);
      
      // Transform them into hot deals with discounts
      const hotDeals = randomDeals.map((product, index) => {
        const discountPercents = [25, 30, 20, 35];
        const discount = discountPercents[index];
        const originalPrice = parseFloat(product.price);
        const salePrice = Math.round(originalPrice * (1 - discount / 100) * 100) / 100;
        
        return {
          ...product,
          title: `🔥 HOT DEAL: ${product.title}`,
          price: salePrice.toString(),
          originalPrice: originalPrice,
          discount: discount
        };
      });
      
      console.log("Random hot deals generated:", hotDeals.length);
      res.json(hotDeals);
    } catch (error) {
      console.error("Failed to fetch hot deals:", error);
      res.status(500).json({ error: "Failed to fetch hot deals" });
    }
  });

  // Get single product
  app.get("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const product = await storage.getProduct(id);
      
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  // Get product reviews
  app.get("/api/products/:id/reviews", async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const productReviews = await db
        .select()
        .from(reviews)
        .where(eq(reviews.productId, productId))
        .orderBy(reviews.createdAt);
      
      res.json(productReviews);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch reviews" });
    }
  });

  // Submit a product review
  app.post("/api/products/:id/reviews", async (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const { customerName, rating, title, comment, verified = false, helpful = 0 } = req.body;
      
      // Validate required fields
      if (!customerName || !rating || !title || !comment) {
        return res.status(400).json({ error: "All fields are required" });
      }
      
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: "Rating must be between 1 and 5" });
      }
      
      // Insert the review
      const [newReview] = await db
        .insert(reviews)
        .values({
          productId,
          customerName,
          rating,
          title,
          comment,
          verified,
          helpful,
        })
        .returning();
      
      res.status(201).json(newReview);
    } catch (error) {
      res.status(500).json({ error: "Failed to submit review" });
    }
  });

  // Get cart items
  app.get("/api/cart", async (req, res) => {
    try {
      const userId = req.query.userId as string || "guest";
      const cartItems = await storage.getCartItems(userId);
      
      // Get full product details for each cart item
      const cartWithProducts = await Promise.all(
        cartItems.map(async (item) => {
          const product = await storage.getProduct(item.productId);
          return {
            ...item,
            product,
          };
        })
      );
      
      res.json(cartWithProducts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch cart" });
    }
  });

  // Add to cart
  app.post("/api/cart", async (req, res) => {
    try {
      // Manual validation to handle customPrice field
      const { productId, quantity, userId, customPrice } = req.body;
      
      if (!productId || typeof productId !== 'number') {
        return res.status(400).json({ error: "Valid productId is required" });
      }
      
      if (quantity && (typeof quantity !== 'number' || quantity < 1)) {
        return res.status(400).json({ error: "Quantity must be a positive number" });
      }
      
      const cartData = {
        productId,
        quantity: quantity || 1,
        userId: userId || "guest",
        ...(customPrice && { customPrice: customPrice.toString() })
      };
      
      const cartItem = await storage.addToCart(cartData);
      res.json(cartItem);
    } catch (error) {
      console.error('Add to cart error:', error);
      res.status(500).json({ error: "Failed to add to cart" });
    }
  });

  // Update cart item
  app.put("/api/cart/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { quantity } = req.body;
      
      if (quantity <= 0) {
        await storage.removeFromCart(id);
        res.json({ message: "Item removed from cart" });
      } else {
        const updatedItem = await storage.updateCartItem(id, quantity);
        res.json(updatedItem);
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to update cart item" });
    }
  });

  // Remove from cart
  app.delete("/api/cart/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.removeFromCart(id);
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove from cart" });
    }
  });

  // Enhanced guest checkout with email collection and conversion token
  app.post("/api/checkout/guest", async (req, res) => {
    try {
      // Rate limiting check (simple in-memory)
      const clientKey = `${req.ip}_${(req as any).sessionID || 'unknown'}`;
      const rateLimit = guestCheckoutRateLimit.get(clientKey) || 0;
      if (rateLimit >= 5) {
        return res.status(429).json({ 
          error: "Too many attempts",
          message: "Please wait before trying again"
        });
      }
      guestCheckoutRateLimit.set(clientKey, rateLimit + 1);
      setTimeout(() => {
        guestCheckoutRateLimit.delete(clientKey);
      }, 10 * 60 * 1000); // 10 minutes

      // Honeypot check
      if (req.body.website) {
        return res.status(400).json({ error: "Invalid submission" });
      }

      const { email, displayName = null } = req.body;
      
      if (!email || !email.includes('@')) {
        return res.status(400).json({ error: "Valid email is required" });
      }

      const sessionId = (req as any).sessionID || `guest-${Date.now()}`;
      const cartItems = await storage.getCartItems("guest");
      
      if (cartItems.length === 0) {
        return res.status(400).json({ error: "Cart is empty" });
      }

      // Calculate total server-side
      let total = 0;
      const orderItemsData: Array<{
        productId: number;
        quantity: number;
        price: string;
        title: string;
        image: string;
      }> = [];
      
      for (const cartItem of cartItems) {
        const product = await storage.getProduct(cartItem.productId);
        if (product) {
          const price = cartItem.customPrice ? parseFloat(cartItem.customPrice) : parseFloat(product.salePrice || product.price);
          const itemTotal = price * cartItem.quantity;
          total += itemTotal;
          orderItemsData.push({
            productId: product.id,
            quantity: cartItem.quantity,
            price: price.toString(),
            title: product.title,
            image: product.image,
          });
        }
      }

      // Generate order number and conversion token
      const orderNumber = `GUEST-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const conversionToken = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
      const conversionExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Create guest order (manually insert with all fields)
      const [order] = await db
        .insert(orders)
        .values({
          orderNumber,
          userId: null,
          total: total.toString(),
          status: "confirmed",
          isGuest: true,
          guestEmail: email,
          guestDisplayName: displayName,
          sessionId,
          conversionToken,
          conversionTokenExpiry: conversionExpiry,
        })
        .returning();

      // Create order items
      for (const itemData of orderItemsData) {
        await storage.createOrderItem({
          orderId: order.id,
          ...itemData,
        });
      }

      // Clear guest cart
      await storage.clearCart("guest");

      res.json({ 
        orderId: order.id,
        orderNumber,
        conversionToken,
        total: order.total,
        message: "Order confirmed! Thank you for trying BuyNothing - no real money was charged!"
      });
    } catch (error) {
      console.error("Guest checkout error:", error);
      res.status(500).json({ error: "Failed to process checkout" });
    }
  });

  // Convert guest order to user account (after signup)
  app.post("/api/orders/convert", authenticateToken, async (req: any, res) => {
    try {
      const { conversionToken } = req.body;
      const userId = req.user.id;

      if (!conversionToken) {
        return res.status(400).json({ error: "Conversion token required" });
      }

      // Find order with this token
      const [guestOrder] = await db
        .select()
        .from(orders)
        .where(and(
          eq(orders.conversionToken, conversionToken),
          eq(orders.isGuest, true)
        ));

      if (!guestOrder) {
        return res.status(404).json({ error: "Order not found or already converted" });
      }

      // Check if token is expired (24 hours)
      const now = new Date();
      if (guestOrder.conversionTokenExpiry && new Date(guestOrder.conversionTokenExpiry) < now) {
        return res.status(400).json({ 
          error: "Conversion token expired",
          message: "This order can no longer be converted. Please contact support for assistance."
        });
      }

      // Convert order to user account
      const [convertedOrder] = await db
        .update(orders)
        .set({
          userId: userId.toString(),
          isGuest: false,
          conversionToken: null,
          conversionTokenExpiry: null,
          guestEmail: null,
          guestDisplayName: null,
          sessionId: null
        })
        .where(eq(orders.id, guestOrder.id))
        .returning();

      res.json({
        success: true,
        orderId: convertedOrder.id,
        orderNumber: convertedOrder.orderNumber,
        message: "Order successfully converted to your account!"
      });
    } catch (error) {
      console.error("Order conversion error:", error);
      res.status(500).json({ error: "Failed to convert order" });
    }
  });

  // Create order with NoBucks balance checking (for authenticated users)
  app.post("/api/orders", authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id.toString();
      const cartItems = await storage.getCartItems(userId);
      
      if (cartItems.length === 0) {
        return res.status(400).json({ error: "Cart is empty" });
      }

      // Calculate total server-side to prevent client manipulation
      let total = 0;
      const orderItemsData: Array<{
        productId: number;
        quantity: number;
        price: string;
        title: string;
        image: string;
      }> = [];
      
      for (const cartItem of cartItems) {
        const product = await storage.getProduct(cartItem.productId);
        if (product) {
          // Use custom price if available (for clearance items), otherwise use product price
          const price = cartItem.customPrice ? parseFloat(cartItem.customPrice) : parseFloat(product.price);
          const itemTotal = price * cartItem.quantity;
          total += itemTotal;
          orderItemsData.push({
            productId: product.id,
            quantity: cartItem.quantity,
            price: price.toString(),
            title: product.title,
            image: product.image,
          });
        }
      }

      // Check user's NoBucks balance
      const user = await storage.getUserById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const userBalance = parseFloat(user.creditBalance || "0");
      if (total > userBalance) {
        return res.status(400).json({ 
          error: "Insufficient NoBucks balance", 
          balance: userBalance,
          total: total,
          message: `You need $${(total - userBalance).toFixed(2)} more NoBucks. Complete more anti-consumption tasks to earn rewards!`
        });
      }

      // Generate order number
      const orderNumber = `GH-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Create order and deduct balance
      const order = await storage.createOrder({
        orderNumber,
        userId,
        total: total.toString(),
        status: "confirmed",
      });

      // Create order items
      for (const itemData of orderItemsData) {
        await storage.createOrderItem({
          orderId: order.id,
          ...itemData,
        });
      }

      // Deduct balance from user
      const newBalance = userBalance - total;
      await storage.updateUser(req.user.id, {
        creditBalance: newBalance.toFixed(2),
      });

      // Clear cart
      await storage.clearCart(userId);

      // Update user's money saved 
      await storage.updateUserMoneySaved(req.user.id, total);
      
      // Create savings event record
      await storage.createSavingsEvent({
        userId: req.user.id,
        eventType: 'jbn_purchase',
        amountSaved: total.toString(),
        description: `NoBucks purchase completed - spent $${total.toFixed(2)} in NoBucks`,
      });

      res.json({ 
        ...order, 
        newBalance: newBalance,
        message: `Purchase successful! Remaining NoBucks balance: $${newBalance.toFixed(2)}`
      });
    } catch (error) {
      console.error("Order creation error:", error);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  // Get orders for the authenticated user only
  app.get("/api/orders", authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id.toString();
      const orders = await storage.getOrders(userId);

      // Get order items for each order
      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const items = await storage.getOrderItems(order.id);
          return {
            ...order,
            items,
          };
        })
      );

      res.json(ordersWithItems);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  // Get single order — registered orders require ownership; guest orders are
  // fetchable by id for post-checkout tracking but only expose safe fields
  // (never guestEmail / conversionToken / sessionId)
  app.get("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getOrder(id);

      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      if (order.userId) {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
          return res.status(404).json({ error: "Order not found" });
        }
        try {
          const decoded = jwt.verify(token, JWT_SECRET) as { userId: number };
          if (decoded.userId.toString() !== order.userId) {
            return res.status(404).json({ error: "Order not found" });
          }
        } catch {
          return res.status(404).json({ error: "Order not found" });
        }
      }

      const items = await storage.getOrderItems(order.id);
      res.json({
        id: order.id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt,
        isGuest: order.isGuest,
        items,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch order" });
    }
  });

  // Download Chrome extension
  app.get("/api/download/buynothing-guard-extension.zip", async (req, res) => {
    try {
      const zipPath = path.join(process.cwd(), 'chrome-extension.zip');
      
      // Check if zip file exists, if not create it
      if (!fs.existsSync(zipPath)) {
        return res.status(404).json({ error: "Extension zip file not found" });
      }
      
      // Set response headers for zip download
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="buynothing-guard-extension.zip"');
      
      // Stream the zip file
      const fileStream = fs.createReadStream(zipPath);
      fileStream.pipe(res);
      
    } catch (error) {
      console.error('Download error:', error);
      res.status(500).json({ error: "Failed to prepare extension download" });
    }
  });



  // Health check endpoint to test database connectivity
  app.get("/api/health", async (req, res) => {
    try {
      // Test database connection with timeout for deployment reliability
      const queryPromise = db.select().from(products).limit(1);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Database query timeout (10s)')), 10000)
      );
      
      let result: any[];
      let dbConnectionType = "websocket";
      
      try {
        result = await Promise.race([queryPromise, timeoutPromise]) as any[];
        result = result.length > 0 ? [result[0]] : [];
      } catch (wsError) {
        // If WebSocket connection fails in production, try HTTP fallback
        console.log(`[${process.env.NODE_ENV}] WebSocket connection failed, trying HTTP fallback...`);
        if (process.env.NODE_ENV === 'production') {
          try {
            const { httpDb } = await import('./db-fallback');
            result = await httpDb.select().from(products).limit(1);
            result = result.length > 0 ? [result[0]] : [];
            dbConnectionType = "http-fallback";
          } catch (httpError) {
            console.error(`[${process.env.NODE_ENV}] HTTP fallback also failed:`, httpError);
            throw wsError; // Throw original error for debugging
          }
        } else {
          throw wsError;
        }
      }
      
      // Additional production debugging using same connection type as result query
      let activeCount: any[], totalCount: any[];
      
      if (dbConnectionType === "http-fallback") {
        const { httpDb } = await import('./db-fallback');
        activeCount = await httpDb.select({ count: sql`count(*)` }).from(products).where(eq(products.isActive, true));
        totalCount = await httpDb.select({ count: sql`count(*)` }).from(products);
      } else {
        activeCount = await db.select({ count: sql`count(*)` }).from(products).where(eq(products.isActive, true));
        totalCount = await db.select({ count: sql`count(*)` }).from(products);
      }
      
      res.json({
        status: "healthy",
        database: "connected",
        connectionType: dbConnectionType,
        timestamp: new Date().toISOString(),
        totalProducts: totalCount[0]?.count || 0,
        activeProducts: activeCount[0]?.count || 0
      });
    } catch (error) {
      console.error("Health check failed:", error);
      
      // Enhanced error parsing for production debugging
      let errorMessage = 'Unknown error';
      let errorType = 'Unknown';
      let errorDetails = {};
      
      if (error instanceof Error) {
        errorMessage = error.message;
        errorType = error.name;
        errorDetails = {
          name: error.name,
          message: error.message,
          stack: error.stack
        };
      } else if (typeof error === 'object' && error !== null) {
        errorMessage = JSON.stringify(error);
        errorType = 'ObjectError';
        errorDetails = error;
      } else {
        errorMessage = String(error);
        errorDetails = { rawError: error };
      }
      
      console.error("Parsed error details:", errorDetails);

      // Full diagnostics stay in server logs; the public response says only that we're down
      res.status(500).json({
        status: "unhealthy",
        database: "disconnected",
        timestamp: new Date().toISOString()
      });
    }
  });

  // Rewards API routes
  app.get('/api/rewards', authenticateToken, async (req: any, res) => {
    try {
      const user = req.user;
      const allRewards = await storage.getRewards();
      const userRewards = await storage.getUserRewards(user.id);
      
      // Mark which rewards the user has completed
      const rewardsWithStatus = allRewards.map(reward => ({
        ...reward,
        completed: userRewards.some(ur => ur.rewardId === reward.id),
        completedAt: userRewards.find(ur => ur.rewardId === reward.id)?.completedAt
      }));
      
      res.json(rewardsWithStatus);
    } catch (error) {
      console.error('Get rewards error:', error);
      res.status(500).json({ error: "Failed to fetch rewards" });
    }
  });

  app.post('/api/rewards/:id/complete', authenticateToken, async (req: any, res) => {
    try {
      const user = req.user;
      const rewardId = parseInt(req.params.id);
      
      if (isNaN(rewardId)) {
        return res.status(400).json({ error: "Invalid reward ID" });
      }
      
      const result = await storage.completeReward(user.id, rewardId);
      
      if (!result.success) {
        return res.status(400).json({ error: result.error });
      }
      
      res.json({ 
        success: true, 
        newBalance: result.newBalance,
        message: "Reward completed successfully!"
      });
    } catch (error) {
      console.error('Complete reward error:', error);
      res.status(500).json({ error: "Failed to complete reward" });
    }
  });

  // Download endpoint for project files - must be before catch-all route
  app.get('/api/download/:filename', (req, res) => {
    console.log(`Download request for: ${req.params.filename}`);
    const filename = req.params.filename;
    const allowedFiles = [
      'buynothing-minimal.zip',
      'buynothing-client.zip', 
      'buynothing-server.zip',
      'buynothing-code.tar.gz',
      'download-test.txt',
      'quick-setup.md',
      'project-recreation-guide.txt'
    ];
    
    if (!allowedFiles.includes(filename)) {
      console.log(`File not allowed: ${filename}`);
      return res.status(404).json({ error: 'File not found' });
    }
    
    const filePath = path.join(process.cwd(), filename);
    console.log(`Looking for file at: ${filePath}`);
    
    if (!fs.existsSync(filePath)) {
      console.log(`File does not exist: ${filePath}`);
      return res.status(404).json({ error: 'File does not exist' });
    }
    
    console.log(`Serving file: ${filePath}`);
    res.download(filePath, filename);
  });

  // Serve midjourney images statically with nested folder support
  app.get('/midjourney-images/*', (req, res) => {
    const imagePath = req.path.replace('/midjourney-images/', '');
    let fullPath = path.join(process.cwd(), 'midjourney-images', imagePath);
    
    // Check if file exists directly
    if (fs.existsSync(fullPath)) {
      return res.sendFile(fullPath);
    }
    
    // Handle nested folder structure for women's clothing and beauty
    const fileName = path.basename(imagePath);
    const category = imagePath.split('/')[0];
    
    if (category === 'womens-clothing') {
      const nestedPath = path.join(process.cwd(), 'midjourney-images', 'womens-clothing', 'Womens Clothes', fileName);
      if (fs.existsSync(nestedPath)) {
        return res.sendFile(nestedPath);
      }
    }
    
    if (category === 'beauty-and-personal-care') {
      const nestedPath = path.join(process.cwd(), 'midjourney-images', 'beauty-and-personal-care', 'Beauty and Personal Care', fileName);
      if (fs.existsSync(nestedPath)) {
        return res.sendFile(nestedPath);
      }
    }
    
    res.status(404).json({ error: 'Image not found' });
  });

  // Image proxy route - cache and optimize Cloudinary images
  app.get("/i/:mode(p|u)/:id?", imageProxy);

  // Admin rotation endpoint
  app.post("/admin/rotate-core-set", async (req, res) => {
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({ error: "Admin endpoints disabled in production" });
    }
    
    try {
      const { rotateCoreSet } = await import("./rotation/rotate-core-set");
      const result = await rotateCoreSet();
      res.json({ success: true, ...result });
    } catch (error) {
      console.error("Rotation error:", error);
      res.status(500).json({ error: "Rotation failed", details: error instanceof Error ? error.message : String(error) });
    }
  });

  // Image proxy health check
  app.get("/api/image-cache/health", async (req, res) => {
    try {
      const fs = await import('fs');
      const path = await import('path');
      const cacheDir = path.join(process.cwd(), "image-cache");
      
      if (!fs.existsSync(cacheDir)) {
        return res.json({ 
          status: "ok", 
          cacheDir: cacheDir,
          exists: false,
          cachedImages: 0 
        });
      }
      
      const files = fs.readdirSync(cacheDir);
      const cacheSize = files.reduce((total, file) => {
        const filePath = path.join(cacheDir, file);
        try {
          return total + fs.statSync(filePath).size;
        } catch {
          return total;
        }
      }, 0);
      
      res.json({
        status: "ok",
        cacheDir: cacheDir,
        exists: true,
        cachedImages: files.length,
        cacheSizeMB: (cacheSize / 1024 / 1024).toFixed(2)
      });
    } catch (error) {
      res.status(500).json({ error: "Cache health check failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

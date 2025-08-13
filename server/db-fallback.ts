import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from "@shared/schema";
import { eq, sql as drizzleSql } from "drizzle-orm";

// Fallback HTTP connection for production if WebSocket pooling fails
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

const isProduction = process.env.NODE_ENV === 'production';
console.log(`[${process.env.NODE_ENV}] Setting up HTTP fallback connection`);

// For HTTP fallback, try direct connection first, then pooler
let connectionString = process.env.DATABASE_URL;
if (isProduction && connectionString?.includes('.aws.neon.tech')) {
  // Use direct connection for HTTP fallback too
  console.log(`[${process.env.NODE_ENV}] HTTP fallback using direct connection: ${connectionString.split('@')[1].split('/')[0]}`);
} else if (isProduction) {
  console.log(`[${process.env.NODE_ENV}] HTTP fallback using connection: ${connectionString?.split('@')[1].split('/')[0] || 'unknown'}`);
}

const sql = neon(connectionString);
export const httpDb = drizzle(sql, { schema });
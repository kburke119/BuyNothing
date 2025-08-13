import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Use pooled connection for production deployments
const connectionString = process.env.DATABASE_URL;
const isProduction = process.env.NODE_ENV === 'production';

console.log(`[${process.env.NODE_ENV || 'development'}] Database configuration:`);
console.log(`[${process.env.NODE_ENV || 'development'}] Original connection string domain:`, connectionString?.match(/[^@]*\.neon\.tech/)?.[0] || 'not found');

// For production, use direct connection instead of pooler to avoid fetch failures
let productionConnectionString = connectionString;

if (isProduction && connectionString?.includes('.aws.neon.tech')) {
  // Test both direct and pooler endpoints
  const directConnection = connectionString;
  const poolerConnection = connectionString.replace(/\.([^.]+)\.aws\.neon\.tech/, '-pooler.$1.aws.neon.tech');
  
  console.log(`[${process.env.NODE_ENV}] Direct endpoint: ${directConnection.split('@')[1].split('/')[0]}`);
  console.log(`[${process.env.NODE_ENV}] Pooler endpoint: ${poolerConnection.split('@')[1].split('/')[0]}`);
  
  // Use direct connection to avoid NeonDbError: fetch failed issues with pooler
  productionConnectionString = directConnection;
  console.log(`[${process.env.NODE_ENV}] Using direct connection for production reliability`);
}

console.log(`[${process.env.NODE_ENV || 'development'}] Final connection domain:`, productionConnectionString?.match(/[^@]*\.neon\.tech/)?.[0] || 'not found');

export const pool = new Pool({ 
  connectionString: productionConnectionString,
  maxUses: 1000, // Reasonable connection reuse limit
  idleTimeoutMillis: isProduction ? 20000 : 30000, // Shorter timeout in production
  max: isProduction ? 3 : 10, // Even fewer connections for production
  connectionTimeoutMillis: isProduction ? 30000 : 15000, // Longer connection timeout for production
  allowExitOnIdle: isProduction, // Allow exit on idle in production
});

export const db = drizzle({ client: pool, schema });

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM, closing database pool...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('Received SIGINT, closing database pool...');
  await pool.end();
  process.exit(0);
});

// Handle uncaught exceptions with better error logging
process.on('uncaughtException', async (err) => {
  console.error(`[${process.env.NODE_ENV}] Uncaught Exception:`, {
    name: err.name,
    message: err.message,
    stack: err.stack,
    code: (err as any).code,
    errno: (err as any).errno
  });
  try {
    await pool.end();
  } catch (e) {
    console.error('Error closing pool:', e);
  }
  process.exit(1);
});

process.on('unhandledRejection', async (reason, promise) => {
  console.error(`[${process.env.NODE_ENV}] Unhandled Rejection at:`, promise, 'reason:', {
    name: reason instanceof Error ? reason.name : 'Unknown',
    message: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : 'No stack'
  });
  try {
    await pool.end();
  } catch (e) {
    console.error('Error closing pool:', e);
  }
  process.exit(1);
});
# BuyNothing - Quick Setup Guide

## Essential Files to Recreate the Project

### 1. package.json
```json
{
  "name": "buynothing",
  "version": "1.0.0",
  "scripts": {
    "dev": "NODE_ENV=development tsx server/index.ts",
    "build": "vite build && esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist",
    "db:push": "drizzle-kit push"
  },
  "dependencies": {
    "@neondatabase/serverless": "^0.9.0",
    "drizzle-orm": "^0.33.0",
    "express": "^4.18.2",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "wouter": "^3.0.0",
    "zustand": "^4.4.1"
  }
}
```

### 2. Environment Variables Needed
- DATABASE_URL (Neon PostgreSQL connection string)
- JWT_SECRET (any random string)

### 3. Core Features
- 1,309 AI-generated products with rotating catalog
- NoBucks reward system with spinning wheel
- Guest checkout and user authentication
- Mobile-optimized responsive design
- Google Analytics integration
- PayPal donation support

### 4. Database Schema
The app uses PostgreSQL with Drizzle ORM. Run `npm run db:push` to create tables.

### 5. Product Images
Images are hosted on Cloudinary and load automatically when the database is populated.

## Quick Start
1. Create new Replit project
2. Copy package.json above
3. Run `npm install`
4. Set environment variables in Secrets
5. Run `npm run db:push`
6. Run `npm run dev`

Your therapeutic shopping simulator will be ready to help users practice mindful consumption!
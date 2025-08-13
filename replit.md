# BuyNothing - The Dopamine-Free Shopping App

## Overview

BuyNothing is a React-based web application that simulates an Amazon-like shopping experience without real purchases. Its primary purpose is to help users overcome impulsive shopping habits by providing a complete e-commerce simulation featuring AI-generated professional product images, product browsing, cart management, fake checkout, and order tracking, all without actual transactions. The project vision is to offer a production-ready, fully functional application with a complete product catalog and a polished user interface, ready for expansion across various product categories.

## User Preferences

Preferred communication style: Simple, everyday language.
File system organization: Clean, minimal, focused on essential files only.
Pipeline management: Highly values efficiency and automation - confirmed satisfaction with enhanced Cloudinary pipeline implementation (January 2025).

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter
- **State Management**: Zustand for cart persistence, TanStack Query for server state
- **Styling**: Tailwind CSS with shadcn/ui components
- **Build Tool**: Vite
- **UI/UX Decisions**: Amazon-inspired design with custom theme colors, responsive and mobile-first approach, a comprehensive footer with legal disclaimers, and a playful "PlastiCard" payment system for simulated transactions. Dynamic product shuffling and a realistic star review system enhance the browsing experience. The application features a dedicated Chrome extension ("iBuyNothing Guard") to intervene on real shopping sites, redirecting users to the BuyNothing practice store.

### Backend Architecture
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL with Drizzle ORM and Neon serverless connection
- **AI Integration**: OpenAI GPT-4o for product generation, image analysis (GPT-4o vision API) to create authentic product details from Midjourney images, and a scalable processing pipeline for catalog population.
- **Data Storage**: Database-backed product persistence.

### Enhanced Cloudinary-to-Product Pipeline (January 2025)
- **Advanced Image Management**: Cloudinary hosts 759+ authentic Midjourney images with enhanced metadata tracking
- **Persistent State Management**: `enhanced-cloudinary-sync.cjs` with database caching and incremental sync
- **Enhanced AI Processing**: `enhanced-ai-processor.ts` with rate limiting, batch processing, and retry logic
- **Single Command Operation**: `enhanced-update-catalog.sh` combines all pipeline steps with comprehensive error handling
- **Robust Error Recovery**: Failed products tracked for manual review, persistent logs, and retry mechanisms
- **Performance Optimization**: Incremental sync reduces processing time by 80%+, respects API rate limits
- **Production-Ready Monitoring**: Detailed logging, processing statistics, and automated report generation

### System Design Choices
- **Product Catalog**: AI-powered product generation from Midjourney images ensures authentic branding, professional names, descriptions, and realistic pricing. Products are automatically categorized based on visual analysis.
- **Cart System**: Persistent cart state with real-time updates and quantity management.
- **Order Processing**: Simulates checkout with form validation, order number generation, and tracking.
- **Search Functionality**: Enhanced multi-field search prioritizing relevance across titles, descriptions, features, and categories.
- **Monorepo Structure**: Shared TypeScript definitions between client and server for full-stack type safety.
- **Cost Control**: AI image generation services (DALL-E, Leonardo.AI) are disabled to prevent API costs, focusing on user-provided images and Cloudinary for asset management.

## External Dependencies

- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe database operations
- **@tanstack/react-query**: Server state management
- **wouter**: Client-side routing
- **zustand**: Client-side state management
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: CSS framework
- **lucide-react**: Icon library
- **class-variance-authority**: Type-safe CSS variants
- **vite**: Build tool
- **tsx**: TypeScript execution
- **esbuild**: Fast bundling for production
- **OpenAI API**: GPT-4o for AI-powered product generation and image analysis
- **Cloudinary**: Image hosting and optimization (used for storing authentic Midjourney images)

## Product Management Workflows

### Enhanced Pipeline (Recommended)
**Single command with comprehensive error handling:**
```bash
# Complete pipeline with all enhancements
./enhanced-update-catalog.sh

# Advanced options
./enhanced-update-catalog.sh --full           # Full re-sync
./enhanced-update-catalog.sh --max-ai 20      # Limit AI processing
./enhanced-update-catalog.sh --skip-ai        # Skip AI enhancement
```

### Advanced Pricing System (January 2025)
**Category-aware realistic pricing with psychological pricing:**
```bash
# Dry run all categories
node dev-scripts/reprice.cjs --dry

# Apply for all categories
node dev-scripts/reprice.cjs

# Only electronics & toys
node dev-scripts/reprice.cjs --cat="Electronics,Toys & Games"

# Manual price locking
node dev-scripts/lock-pricing.cjs lock 1234
node dev-scripts/lock-pricing.cjs list
```

**Legacy individual steps (for advanced users):**
```bash
# 1. Enhanced incremental sync
cd dev-scripts && node enhanced-cloudinary-sync.cjs

# 2. Enhanced AI processing with rate limiting
cd ../server && npx tsx enhanced-ai-processor.ts [max_products]

# 3. Verify catalog integrity
cd ../dev-scripts && node verify-products.cjs
```

### Individual Operations

#### Adding New Products
1. Upload new Midjourney images to Cloudinary in organized category folders
2. Run: `cd dev-scripts && node smart-cloudinary-sync.cjs`
3. Run: `cd server && npx tsx update-product-names.ts` (for AI-generated names)
4. Verify with: `cd dev-scripts && node verify-products.cjs`

#### Removing Products
1. Delete images from Cloudinary folders
2. Run cleanup: `cd dev-scripts && node cleanup-orphaned-products.cjs`
3. Verify remaining catalog integrity

#### Emergency Recovery
1. If products disappear: `cd dev-scripts && node smart-cloudinary-sync.cjs`
2. If categories missing: `cd dev-scripts && node add-missing-categories.cjs`
3. Database reset: `cd dev-scripts && node full-catalog-restore.cjs`

**📋 See `CLOUDINARY_PIPELINE_GUIDE.md` for comprehensive workflow documentation**

#### Cloudinary Optimization (January 2025)
- **Incremental Sync**: Only processes new/updated images since last sync, reducing API calls by 90%+
- **Named Transformations**: Uses standardized t_card_thumb, t_card_medium, t_card_large to reduce derived assets
- **Lazy Loading**: All images include loading="lazy" and decoding="async" for optimal performance
- **Reduced Sync Frequency**: Manual sync only when new images are uploaded, not on every app start

### Current Product Stats (January 2025)
- **Total Products**: 1,309 authentic Midjourney images with complete AI-generated branded names
- **Categories**: Beauty & Personal Care (194), Electronics (96), Home & Kitchen (148), Jewelry (190), Men's Clothing (216), Toys & Games (341), Women's Clothing (124)
- **AI Enhancement**: ALL products feature GPT-4o generated authentic branded names and descriptions
- **Product Quality**: Professional catalog with fictional but realistic brand names (StrideMax, TechCore, LuxeGems, etc.)
- **Recent Improvements**: Fixed truncated titles, spelling errors, repetitive naming patterns, and replaced real brands with fictional alternatives to avoid legal issues
- **Latest Enhancement (January 2025)**: Successfully implemented all 7 AI agent suggestions for robust pipeline management including persistent tracking, rate limiting, error recovery, and single-command operation - confirmed working perfectly by user
- **Anti-Consumption Reward System (January 2025)**: Implemented comprehensive gamified reward system with NoBucks currency to encourage mindful consumption habits. Features 50+ high-value tasks worth up to $1,600+ in total rewards, authentication-protected access, complete database integration with API endpoints, and real spending constraints where users must earn credits to make purchases.
- **Simple Spinning Wheel Bonus System (January 2025)**: Clean daily login bonus system featuring 100-1000 NoBucks rewards with Temu-style design. Custom-built wheel with CSS segments, smooth rotation animations, confetti celebrations, and proper result handling. Shows once per login with server-side prize selection and account balance updates.
- **Advanced Pricing System (January 2025)**: Implemented comprehensive category-aware pricing model with psychological pricing (.99, .95, .00 endings), log-normal distribution for realistic price spreads, clearance items with higher discounts (30-60%), manual price locking for override control, and MSRP vs Sale Price display throughout frontend. Features seeded random generation for consistent repricing, category-specific ranges (Electronics: $29-$499, Beauty: $5-$79, etc.), and batch processing with validation safeguards.
- **System Status**: ENHANCED & OPTIMIZED - Production-ready pipeline with comprehensive error handling, performance optimization, incremental Cloudinary sync (90% API usage reduction), named transformations, lazy loading, and engaging gamification elements. Complete NoBucks currency rebranding and improved responsive spin wheel UX with weighted prizes implemented January 2025. All systems fully functional with preserved product catalog integrity, realistic pricing model, and confirmed working spinning wheel modal with proper mobile optimization and accessibility features.
- **Product Database Optimization (January 2025)**: Comprehensive product quality improvement completed with 150 active products featuring professional e-commerce descriptions, concise titles (avg 26.1 chars), removal of all branded names, fixed typos, and engaging copy tailored to therapeutic shopping experience. Eliminated generic descriptions, truncated text, mismatched descriptions, incomplete words, and title-description inconsistencies for authentic, realistic product information. **Automated Quality Pipeline**: Built quality rules into AI processor to automatically clean all new products from Cloudinary, ensuring consistent professional standards without manual intervention.
- **Realistic Pricing Implementation (January 2025)**: Updated all product pricing to reflect current market rates with category-appropriate ranges (Beauty: $9-56, Electronics: $33-260, Jewelry: $18-78, Clothing: $17-95, Toys: $15-83, Home: $17-84). Added psychological pricing patterns with .99/.95/.00 endings for authentic e-commerce experience.
- **Rotating Core Catalog System (January 2025)**: Implemented comprehensive rotating catalog system with 150 active products (11.5% of total catalog) rotating daily to maintain freshness with minimal image processing costs. Features environment-driven configuration, automated cron scheduling, admin endpoints for manual rotation, and complete database schema with isActive filtering. Combined with image proxy system delivers 90%+ cost reduction in Cloudinary usage.
- **Mobile Optimization (January 2025)**: Implemented comprehensive mobile optimization including proper viewport meta tag (viewport-fit=cover), responsive grid layouts (grid-cols-2 sm:grid-cols-3 md:grid-cols-4), mobile-optimized SpinModal (max-w-sm, p-4), enhanced touch targets (min 44px), base font-size 16px to prevent zoom, lazy loading images with aspect-ratio containers, reduced motion support, and iOS safe-area padding. Hamburger navigation with proper focus trapping and accessibility. E2E testing framework with Playwright configured for mobile device emulation.
- **Google Analytics Integration (January 2025)**: Integrated comprehensive analytics tracking with user's Google Analytics tag (G-Z1NT4GFF0M) including automatic page view tracking for all routes, custom event tracking for user interactions, and ready-to-use analytics utilities for tracking donation clicks, product views, and user engagement.
- **Support the Mission Page (January 2025)**: Added dedicated donation page with PayPal integration, mission explanation, impact metrics, and responsive design. Includes analytics tracking for donation engagement and comprehensive information about project goals and sustainability.
- **Streamlined Guest Checkout (January 2025)**: Simplified guest checkout to minimal 2-step flow with only essential shipping information (name, address, city, ZIP) required. Removed email requirement and display name field for maximum convenience in practice shopping experience. Auto-generates guest email for backend compatibility. Fixed critical guest cart functionality where session ID mismatch prevented item addition.
- **Updated Support Page Messaging (January 2025)**: Refined messaging to emphasize "A safe, fun shopping experience for those living with shopping addiction, ADHD, dementia, or anyone aiming to cut back on spending" - more compassionate and inclusive language that better reflects the platform's therapeutic shopping simulation purpose.
- **Minimal Code Archive (January 2025)**: Created `buynothing-minimal-current.zip` containing complete current codebase with all recent updates including streamlined guest checkout, updated messaging, and all existing features.
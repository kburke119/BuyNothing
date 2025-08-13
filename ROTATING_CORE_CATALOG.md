# 🔄 Rotating Core Catalog System

## Overview
The rotating core catalog system keeps your BuyNothing store feeling fresh with fewer source images by rotating a subset of products daily/weekly while maintaining the illusion of a large catalog.

## 📊 Current Status
- **Total Products**: 1,309 in database
- **Active Products**: 150 (shown in storefront)
- **Rotation**: Daily at 6:00 AM (configurable)
- **Coverage**: 11.5% of catalog active at any time

## 🔧 Configuration

### Environment Variables
```bash
# Rotation System
ROTATION_ENABLED=true          # Enable/disable rotation
CORE_SET_SIZE=150             # Number of active products
ROTATION_CRON=0 6 * * *       # Daily at 6am (cron format)
ROTATION_STRATEGY=random      # random or weighted
ALWAYS_ACTIVE_IDS=            # CSV of product IDs to always keep active
SHOW_ALL_PRODUCTS=false       # Override to show all products (debug)

# Image Proxy
IMAGE_DEFAULT_FMT=webp        # Default image format
IMAGE_DEFAULT_Q=72            # Default quality
IMAGE_ALLOWED_WIDTHS=384,640,1024,1280  # Responsive breakpoints
```

### Database Schema
```sql
-- Added to products table
is_active BOOLEAN DEFAULT false       -- Only these show in storefront
last_rotated_at TIMESTAMP            -- Track rotation history
```

## 🚀 Usage

### Manual Operations
```bash
# Rebalance core set to exact size
npm run rebalance-core

# Prebuild image derivatives for active products
npm run prebuild-images

# Test admin rotation endpoint
curl -X POST http://localhost:5000/admin/rotate-core-set

# Check rotation status
curl http://localhost:5000/api/image-cache/health
```

### Automated Rotation
- **Cron Schedule**: Runs daily at 6:00 AM (configurable)
- **Strategy**: Random selection with optional weighting
- **Always Active**: Specified product IDs never rotate out
- **History Awareness**: Avoids re-activating recently rotated products

## 📈 Benefits

### Cost Optimization
- **Reduced Image Load**: Only cache derivatives for 300 products instead of 1,309
- **Bandwidth Savings**: 77% reduction in image processing needs
- **Storage Efficiency**: Smaller cache footprint for active products

### User Experience
- **Fresh Content**: Daily rotation creates impression of new inventory
- **Consistent Performance**: Smaller active set loads faster
- **Maintained Discovery**: Full catalog still searchable when needed

## 🔍 Monitoring

### Health Check Endpoint
```bash
curl http://localhost:5000/api/image-cache/health
```

Returns cache statistics and derivative counts.

### Rotation Logs
Server automatically logs rotation results:
```
Starting core set rotation with size: 300
Rotation complete: {
  activated: 25,
  deactivated: 25, 
  totalActive: 300,
  totalProducts: 1309,
  alwaysActiveCount: 0
}
```

## 🎯 Rotation Strategies

### Random (Default)
- Purely random selection from inactive products
- Ensures equal opportunity for all products
- Best for balanced catalog representation

### Weighted
- Prefers products not rotated in last 7 days
- Considers view counts (if tracking implemented)
- More sophisticated rotation patterns

## 🛠️ Advanced Features

### Always Active Products
Set `ALWAYS_ACTIVE_IDS=1234,5678,9012` to keep specific products always visible (bestsellers, featured items, etc).

### Debug Mode
Set `SHOW_ALL_PRODUCTS=true` to bypass rotation filter and show entire catalog.

### Production Safety
Admin endpoints automatically disabled in production mode for security.

## 📋 Integration Checklist

✅ Database schema updated with `is_active` and `last_rotated_at`
✅ API routes filter by `isActive = true` 
✅ Frontend uses optimized image proxy with responsive srcSet
✅ Cron scheduler runs daily rotation automatically
✅ Admin endpoint for manual rotation testing
✅ Environment configuration for all settings
✅ Utility scripts for maintenance operations

## 🚀 Production Deployment

1. **Environment Setup**: Configure rotation settings in production `.env`
2. **Initial Activation**: Run rebalance script to activate initial core set
3. **Cache Warmup**: Optionally run prebuild script for instant loading
4. **Monitoring**: Track rotation logs and cache health
5. **CDN Configuration**: Ensure `/i/*` routes cached aggressively

---

## ✅ System Ready

Your rotating core catalog system is fully operational and will keep your BuyNothing store feeling fresh while dramatically reducing image processing costs and bandwidth usage.
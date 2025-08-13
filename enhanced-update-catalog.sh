#!/bin/bash

# Enhanced Catalog Update Script
# Implements AI agent suggestions for robust pipeline management
# Single command to sync Cloudinary, process with AI, and verify results

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" >&2
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check environment variables
check_env() {
    log "🔍 Checking environment variables..."
    
    local missing_vars=()
    
    if [ -z "$DATABASE_URL" ]; then
        missing_vars+=("DATABASE_URL")
    fi
    
    if [ -z "$CLOUDINARY_CLOUD_NAME" ]; then
        missing_vars+=("CLOUDINARY_CLOUD_NAME")
    fi
    
    if [ -z "$CLOUDINARY_API_KEY" ]; then
        missing_vars+=("CLOUDINARY_API_KEY")
    fi
    
    if [ -z "$CLOUDINARY_API_SECRET" ]; then
        missing_vars+=("CLOUDINARY_API_SECRET")
    fi
    
    if [ ${#missing_vars[@]} -gt 0 ]; then
        error "Missing required environment variables: ${missing_vars[*]}"
        error "Please set these variables before running the catalog update."
        exit 1
    fi
    
    if [ -z "$OPENAI_API_KEY" ]; then
        warn "OPENAI_API_KEY not set - AI processing will be skipped"
    fi
    
    success "Environment variables verified"
}

# Check if database is accessible
check_database() {
    log "🗄️ Checking database connection..."
    
    # Create a simple test query
    if command -v psql &> /dev/null; then
        if echo "SELECT 1;" | psql "$DATABASE_URL" &> /dev/null; then
            success "Database connection verified"
        else
            error "Cannot connect to database. Please check DATABASE_URL"
            exit 1
        fi
    else
        warn "psql not available - skipping database connection test"
    fi
}

# Push database schema changes
push_schema() {
    log "📊 Pushing database schema changes..."
    
    if npm run db:push; then
        success "Database schema updated"
    else
        error "Failed to push database schema"
        exit 1
    fi
}

# Run enhanced Cloudinary sync
sync_cloudinary() {
    log "☁️ Starting enhanced Cloudinary sync..."
    
    cd dev-scripts
    
    # Check if enhanced sync script exists, fallback to original
    if [ -f "enhanced-cloudinary-sync.cjs" ]; then
        local sync_type="incremental"
        if [ "$1" = "--full" ]; then
            sync_type="full"
            log "🔄 Running full sync (--full flag detected)"
        else
            log "📅 Running incremental sync (default)"
        fi
        
        if node enhanced-cloudinary-sync.cjs $([ "$sync_type" = "full" ] && echo "--full"); then
            success "Enhanced Cloudinary sync completed"
        else
            error "Enhanced Cloudinary sync failed"
            cd ..
            exit 1
        fi
    else
        warn "Enhanced sync not found, using original smart-cloudinary-sync.cjs"
        if node smart-cloudinary-sync.cjs; then
            success "Cloudinary sync completed"
        else
            error "Cloudinary sync failed"
            cd ..
            exit 1
        fi
    fi
    
    cd ..
}

# Run enhanced AI processing
process_with_ai() {
    if [ -z "$OPENAI_API_KEY" ]; then
        warn "⚠️ Skipping AI processing - OPENAI_API_KEY not set"
        return 0
    fi
    
    log "🤖 Starting enhanced AI processing..."
    
    cd server
    
    # Check if enhanced AI processor exists, fallback to original
    if [ -f "enhanced-ai-processor.ts" ]; then
        local max_products="${1:-50}"
        log "📋 Processing up to $max_products products with AI"
        
        if npx tsx enhanced-ai-processor.ts "$max_products"; then
            success "Enhanced AI processing completed"
        else
            error "Enhanced AI processing failed"
            cd ..
            exit 1
        fi
    else
        warn "Enhanced AI processor not found, using original update-product-names.ts"
        if npx tsx update-product-names.ts; then
            success "AI processing completed"
        else
            error "AI processing failed"
            cd ..
            exit 1
        fi
    fi
    
    cd ..
}

# Verify catalog integrity
verify_catalog() {
    log "✅ Verifying catalog integrity..."
    
    cd dev-scripts
    
    if node verify-products.cjs; then
        success "Catalog verification completed"
    else
        warn "Catalog verification had issues - check logs above"
    fi
    
    cd ..
}

# Generate summary report
generate_report() {
    log "📊 Generating summary report..."
    
    # Create a timestamp for the report
    local timestamp=$(date +'%Y-%m-%d_%H-%M-%S')
    local report_file="catalog-update-report-$timestamp.txt"
    
    cat > "$report_file" << EOF
# Catalog Update Report
Generated: $(date)

## Environment
- Database: $(echo $DATABASE_URL | sed 's/:[^:]*@/:***@/g')
- Cloudinary: $CLOUDINARY_CLOUD_NAME
- OpenAI: $([ -n "$OPENAI_API_KEY" ] && echo "Configured" || echo "Not configured")

## Process Status
EOF

    # Add sync logs if available
    if [ -f "dev-scripts/sync-cache.json" ]; then
        echo "- Cache entries: $(cat dev-scripts/sync-cache.json | jq 'length' 2>/dev/null || echo 'Unknown')" >> "$report_file"
    fi
    
    # Add AI processing logs if available  
    if [ -f "ai-processing.log" ]; then
        echo "- Latest AI processing log available" >> "$report_file"
        echo "" >> "$report_file"
        echo "## Recent AI Processing Activity" >> "$report_file"
        tail -20 ai-processing.log >> "$report_file" 2>/dev/null || echo "No recent activity" >> "$report_file"
    fi
    
    echo "" >> "$report_file"
    echo "## Recommendations" >> "$report_file"
    echo "- Check for failed products: Look for processing_status = 'failed' in database" >> "$report_file"
    echo "- Monitor rate limits: Ensure AI processing respects OpenAI API limits" >> "$report_file"
    echo "- Regular maintenance: Run catalog verification weekly" >> "$report_file"
    
    success "Report saved to: $report_file"
}

# Main execution function
main() {
    local start_time=$(date +%s)
    
    log "🚀 Starting Enhanced Catalog Update Pipeline"
    echo "=================================================="
    
    # Parse arguments
    local full_sync=false
    local max_ai_products=50
    local skip_ai=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --full)
                full_sync=true
                shift
                ;;
            --max-ai)
                max_ai_products="$2"
                shift 2
                ;;
            --skip-ai)
                skip_ai=true
                shift
                ;;
            --help)
                echo "Usage: $0 [options]"
                echo ""
                echo "Options:"
                echo "  --full        Run full sync instead of incremental"
                echo "  --max-ai N    Process max N products with AI (default: 50)"
                echo "  --skip-ai     Skip AI processing entirely"
                echo "  --help        Show this help"
                exit 0
                ;;
            *)
                warn "Unknown option: $1"
                shift
                ;;
        esac
    done
    
    # Step 1: Pre-flight checks
    check_env
    check_database
    
    # Step 2: Ensure database schema is current
    push_schema
    
    # Step 3: Sync from Cloudinary
    if [ "$full_sync" = true ]; then
        sync_cloudinary --full
    else
        sync_cloudinary
    fi
    
    # Step 4: AI processing (unless skipped)
    if [ "$skip_ai" = false ]; then
        process_with_ai "$max_ai_products"
    else
        log "⏭️ Skipping AI processing (--skip-ai flag)"
    fi
    
    # Step 5: Verify results
    verify_catalog
    
    # Step 6: Generate report
    generate_report
    
    # Calculate duration
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    local minutes=$((duration / 60))
    local seconds=$((duration % 60))
    
    echo "=================================================="
    success "🎉 Enhanced Catalog Update Pipeline Completed!"
    log "⏱️ Total duration: ${minutes}m ${seconds}s"
    
    if [ "$skip_ai" = false ] && [ -n "$OPENAI_API_KEY" ]; then
        log "💡 Next steps:"
        log "   - Review any failed products in the database"
        log "   - Monitor AI processing logs for rate limit issues"
        log "   - Check product catalog for quality and completeness"
    fi
}

# Run main function with all arguments
main "$@"
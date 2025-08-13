#!/bin/bash

echo "🔍 Verifying no legacy currency labels remain..."

# Search for old currency labels, excluding comments and node_modules
legacy_found=$(grep -r "JBN\|Credits\|Points" client/src --exclude-dir=node_modules | grep -v "NoBucks\|Credit Cards\|// old\|//" | grep -v ".png" || true)

if [ -n "$legacy_found" ]; then
    echo "❌ Legacy currency labels found:"
    echo "$legacy_found"
    exit 1
else
    echo "✅ No legacy currency labels found - all references use NoBucks!"
fi

echo "🔍 Checking for proper NoBucks usage..."
nobucks_count=$(grep -r "NoBucks" client/src --exclude-dir=node_modules | wc -l)
echo "✅ Found $nobucks_count references to NoBucks currency"

echo "🎉 Currency verification complete!"
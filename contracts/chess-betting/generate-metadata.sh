#!/bin/bash

# Generate contract metadata (.meta.wasm file)

echo "🔧 Generating Contract Metadata..."
echo ""

cd /home/ayu/Projects/chess-game/contracts/chess-betting

# Build the contract with metadata
echo "📦 Building contract..."
cargo build --release

# The metadata should be in the build output
echo ""
echo "📋 Looking for metadata files..."

# Check if meta.wasm was generated
if [ -f "target/wasm32-gear/release/chess_betting.meta.wasm" ]; then
    echo "✅ Metadata found: target/wasm32-gear/release/chess_betting.meta.wasm"
    ls -lh target/wasm32-gear/release/chess_betting.meta.wasm
else
    echo "⚠️  .meta.wasm not found in expected location"
    echo ""
    echo "Searching for any .meta.wasm files..."
    find target -name "*.meta.wasm" 2>/dev/null
fi

echo ""
echo "📄 WASM files in release directory:"
ls -lh target/wasm32-gear/release/*.wasm 2>/dev/null

echo ""
echo "✅ Done!"

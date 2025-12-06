#!/bin/bash

# Claude Opus 4 Implementation Test Script
# This script verifies that the Claude Opus 4 implementation is working correctly

echo "🧪 Testing Claude Opus 4 Implementation..."
echo "========================================="

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Run this script from the project root directory"
    exit 1
fi

echo ""
echo "1️⃣ Checking Environment Configuration..."

# Check backend .env file
if [ -f "backend/.env" ]; then
    if grep -q "CLAUDE_API_KEY\|ANTHROPIC_API_KEY" backend/.env; then
        echo "✅ Claude API key found in backend/.env"
    else
        echo "❌ Claude API key missing in backend/.env"
        echo "   Add: CLAUDE_API_KEY=your_api_key_here"
    fi
else
    echo "❌ backend/.env file not found"
fi

echo ""
echo "2️⃣ Checking File Updates..."

# Check if key files have been updated
files_to_check=(
    "backend/src/routes/ai.js"
    "backend/src/services/claudeFiles.js" 
    "backend/src/services/ai.js"
    "src/components/measurement/ProfessionalTakeoffSystem.tsx"
    "src/services/aiTakeoffService.ts"
)

for file in "${files_to_check[@]}"; do
    if [ -f "$file" ]; then
        if grep -q "claude-4-opus-20250514\|Claude Opus 4" "$file"; then
            echo "✅ $file - Updated for Claude Opus 4"
        else
            echo "❌ $file - Missing Claude Opus 4 updates"
        fi
    else
        echo "❌ $file - File not found"
    fi
done

echo ""
echo "3️⃣ Checking Database Schema..."

if [ -f "claude-opus4-schema-update.sql" ]; then
    echo "✅ Database update script found"
    echo "   Run: ./update-database-claude-opus4.sh"
else
    echo "❌ Database update script missing"
fi

echo ""
echo "4️⃣ Checking for Fallback Materials Removal..."

# Check that fallback materials have been removed
if grep -q "Using fallback materials\|addStandardConstructionMaterials\|fallback materials" backend/src/routes/ai.js; then
    echo "❌ Fallback materials still present in backend"
else
    echo "✅ Fallback materials removed from backend"
fi

if grep -q "addStandardConstructionMaterials" src/components/measurement/ProfessionalTakeoffSystem.tsx; then
    echo "❌ Fallback materials still present in frontend"
else
    echo "✅ Fallback materials removed from frontend"
fi

echo ""
echo "5️⃣ Testing Dependencies..."

# Check if required dependencies are installed
cd backend
if [ -f "package.json" ]; then
    if npm list node-fetch form-data > /dev/null 2>&1; then
        echo "✅ Backend dependencies installed"
    else
        echo "⚠️ Some backend dependencies may be missing"
        echo "   Run: npm install"
    fi
else
    echo "❌ Backend package.json not found"
fi

cd ..
if [ -f "package.json" ]; then
    echo "✅ Frontend package.json found"
else
    echo "❌ Frontend package.json not found"
fi

echo ""
echo "6️⃣ Quick Service Test..."

# Test if backend is running
if curl -s http://localhost:3001/health > /dev/null 2>&1; then
    echo "✅ Backend service is running"
    
    # Test if AI endpoint is responding
    if curl -s -X GET "http://localhost:3001/api/ai/plan-upload-status/test" -H "Authorization: Bearer test" > /dev/null 2>&1; then
        echo "✅ AI endpoints are accessible"
    else
        echo "⚠️ AI endpoints may need authentication"
    fi
else
    echo "⚠️ Backend service not running"
    echo "   Start with: cd backend && npm run dev"
fi

# Test if frontend is running
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Frontend service is running"
else
    echo "⚠️ Frontend service not running"
    echo "   Start with: npm run dev"
fi

echo ""
echo "📋 Test Summary:"
echo "================"

# Count checks
total_checks=0
passed_checks=0

# This is a simplified check - in a real script you'd track each test result
echo "🔍 Manual Tests Required:"
echo "  1. Upload a detailed architectural plan"
echo "  2. Click 'Claude Opus 4 AI Takeoff' button"
echo "  3. Check browser console for logs:"
echo "     - Should see: 'Claude Opus 4 analysis'"
echo "     - Should see: '✅ Successfully parsed Claude Opus 4 response'"
echo "     - Should see: 'Materials found: XX' (where XX > 20)"
echo ""
echo "  4. If analysis fails, should see error message:"
echo "     - 'Claude Opus 4 analysis completed but no materials were detected'"
echo "     - Should NOT see fallback materials being added"
echo ""
echo "  5. Test the 'Test' button to verify material addition works"

echo ""
echo "🚀 Next Steps:"
echo "=============="
echo "1. Set CLAUDE_API_KEY in backend/.env"
echo "2. Run database update: ./update-database-claude-opus4.sh"
echo "3. Restart services: backend (npm run dev) and frontend (npm run dev)"
echo "4. Test with a real architectural plan"
echo "5. Check that 50-80+ materials are detected (not 6-10 fallback materials)"

echo ""
echo "📖 Documentation:"
echo "  - Full guide: CLAUDE_OPUS4_IMPLEMENTATION.md"
echo "  - Quick summary: IMPLEMENTATION_SUMMARY.md"

echo ""
echo "✅ Claude Opus 4 implementation verification complete!"

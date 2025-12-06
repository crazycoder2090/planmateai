#!/bin/bash

# PlanMate AI Manual Takeoff Tool - Complete Setup Script
echo "🚀 Setting up PlanMate AI Manual Takeoff Tool..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the planmate-ai-architect-main directory"
    exit 1
fi

echo "📁 Current directory: $(pwd)"

# Step 1: Run database migration
echo "🗄️ Running database migration..."
cd backend

if [ ! -f "src/config/database.js" ]; then
    echo "❌ Error: Database config not found. Make sure PostgreSQL is set up."
    exit 1
fi

# Run the migration
node run-manual-elements-migration.js

if [ $? -eq 0 ]; then
    echo "✅ Database migration completed successfully!"
else
    echo "❌ Database migration failed. Please check your PostgreSQL connection."
    exit 1
fi

# Step 2: Install any missing dependencies
echo "📦 Checking backend dependencies..."
npm list joi > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "Installing missing backend dependencies..."
    npm install joi
fi

cd ..

echo "📦 Checking frontend dependencies..."
npm list > /dev/null 2>&1

# Step 3: Verify all files are in place
echo "🔍 Verifying implementation files..."

# Check backend files
BACKEND_FILES=(
    "backend/src/routes/manualElements.js"
    "backend/src/middleware/validation.js" 
    "backend/database/migrations/002_add_manual_elements.sql"
)

for file in "${BACKEND_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        echo "❌ Missing backend file: $file"
        exit 1
    else
        echo "✅ Found: $file"
    fi
done

# Check frontend files
FRONTEND_FILES=(
    "src/components/DrawingToolbar.tsx"
    "src/components/InteractiveDrawingCanvas.tsx"
    "src/components/ElementPropertiesPanel.tsx"
    "src/components/EnhancedPlanViewer.tsx"
)

for file in "${FRONTEND_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        echo "❌ Missing frontend file: $file"
        exit 1
    else
        echo "✅ Found: $file"
    fi
done

echo ""
echo "🎉 Manual Takeoff Tool Setup Complete!"
echo ""
echo "📋 What's been added:"
echo "   ✅ Database table for manual elements"
echo "   ✅ Backend API routes for drawing operations"
echo "   ✅ Frontend drawing toolbar and canvas"
echo "   ✅ Element properties editor"
echo "   ✅ Enhanced plan viewer with drawing capabilities"
echo ""
echo "🚀 To start the application:"
echo "   1. Start backend:  cd backend && npm run dev"
echo "   2. Start frontend: npm run dev"
echo "   3. Open: http://localhost:5173"
echo ""
echo "🎯 New Features Available:"
echo "   • Click 'Draw Mode' in plan viewer to enable drawing tools"
echo "   • Use shape tools (rectangle, line, circle) to draw elements"
echo "   • Use building tools (wall, door, window, room) for specific elements"
echo "   • Click elements to edit properties and dimensions"
echo "   • Save annotations to database with 'Save All'"
echo ""
echo "🎨 Drawing Tools Include:"
echo "   • Selection tool for moving and editing"
echo "   • Shape tools: Rectangle, Line, Circle"
echo "   • Building elements: Wall, Door, Window, Room"
echo "   • Annotation tools: Text, Dimensions"
echo "   • Style controls: Colors, line weights, opacity"
echo ""
echo "💾 All manual annotations are saved to PostgreSQL database!"
echo "📊 Manual elements appear in takeoff summaries and CSV exports!"
echo ""

# Check if services are running
echo "🔍 Checking if services are running..."

# Check backend
curl -s http://localhost:3001/health > /dev/null
if [ $? -eq 0 ]; then
    echo "✅ Backend is running on port 3001"
else
    echo "⚠️  Backend is not running. Start with: cd backend && npm run dev"
fi

# Check frontend
curl -s http://localhost:5173 > /dev/null
if [ $? -eq 0 ]; then
    echo "✅ Frontend is running on port 5173"
else
    echo "⚠️  Frontend is not running. Start with: npm run dev"
fi

echo ""
echo "🎊 Ready to use Manual Takeoff Tools! 🎊"

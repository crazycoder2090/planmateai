#!/bin/bash
# Make script executable with: chmod +x fix-iframe-issue.sh

echo "🔧 Fixing iframe security issue for PDF viewing..."

# Kill any existing backend processes
echo "🛑 Stopping existing backend processes..."
pkill -f "node.*src/app.js" || true
pkill -f "nodemon.*src/app.js" || true

# Give it a moment
sleep 2

# Start backend with the updated configuration
echo "🚀 Starting backend with updated iframe-friendly configuration..."
cd backend

# Check which package manager is available
PACKAGE_MANAGER=""
if command -v bun &> /dev/null; then
    PACKAGE_MANAGER="bun"
    echo "📦 Using Bun package manager"
elif command -v npm &> /dev/null; then
    PACKAGE_MANAGER="npm"
    echo "📦 Using npm package manager"
else
    echo "❌ Neither bun nor npm found. Please install Node.js and npm first."
    exit 1
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "📦 Installing backend dependencies..."
  $PACKAGE_MANAGER install
fi

# Start the backend in background
echo "⚡ Starting backend server..."
if [ "$PACKAGE_MANAGER" = "bun" ]; then
    bun run dev &
else
    npm run dev &
fi
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 5

# Test the backend health
echo "🏥 Testing backend health..."
if curl -f http://localhost:3001/health; then
    echo "✅ Backend is running with iframe-friendly configuration!"
else
    echo "❌ Backend health check failed"
    echo "🔧 Try starting manually:"
    echo "   cd backend"
    echo "   $PACKAGE_MANAGER run dev"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# Test file serving configuration
echo "📁 Testing file serving configuration..."
curl -f http://localhost:3001/test-file-serving || {
  echo "⚠️  File serving test endpoint not responding"
}

echo ""
echo "🎉 Iframe issue fix applied! Here's what was changed:"
echo "  ✅ Disabled X-Frame-Options in Helmet security middleware"
echo "  ✅ Added frameguard: false to allow iframe embedding"
echo "  ✅ Updated static file serving to remove X-Frame-Options headers"
echo "  ✅ Enhanced PlanViewer with better error handling and fallbacks"
echo "  ✅ Added browser compatibility notice in PDF viewer"
echo ""
echo "🔄 Next steps:"
echo "  1. In a new terminal, start your frontend:"
echo "     $PACKAGE_MANAGER run dev"
echo "  2. Try uploading and viewing a PDF plan"
echo "  3. If iframe still fails, use the 'Open in new tab' button"
echo ""
echo "🐛 If you still have issues:"
echo "  - Check browser console for errors"
echo "  - Try opening http://localhost:3001/uploads/plans/[filename] directly"
echo "  - Use Firefox Developer Tools Network tab to see request headers"
echo ""
echo "Backend is running with PID: $BACKEND_PID"
echo "Press Ctrl+C to stop the backend"

# Keep the script running
wait $BACKEND_PID

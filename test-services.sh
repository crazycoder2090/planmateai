#!/bin/bash
# Simple test script - run after starting backend and frontend manually

echo "🧪 Testing PlanMate AI services..."

# Test backend
echo "1. 🏥 Testing backend health..."
if curl -s http://localhost:3001/health > /dev/null; then
  echo "   ✅ Backend is running on port 3001"
else
  echo "   ❌ Backend not responding"
  echo "   💡 Start with: cd backend && npm run dev"
fi

# Test frontend
echo "2. 🌐 Testing frontend..."
if curl -s http://localhost:5173 > /dev/null; then
  echo "   ✅ Frontend is running on port 5173"
else
  echo "   ❌ Frontend not responding"
  echo "   💡 Start with: npm run dev"
fi

# Test file serving
echo "3. 📁 Testing file serving..."
response=$(curl -s http://localhost:3001/test-file-serving)
if [[ $response == *"File serving is configured"* ]]; then
  echo "   ✅ File serving configured correctly"
else
  echo "   ⚠️  File serving may have issues"
fi

echo ""
echo "🎯 Ready to test PDF viewing!"
echo "1. Open http://localhost:5173 in Firefox"
echo "2. Upload a PDF plan"
echo "3. Select it from the sidebar"
echo "4. ✅ It should display without the iframe blocking error!"

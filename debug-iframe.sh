#!/bin/bash
# Make script executable with: chmod +x debug-iframe.sh

echo "🔍 Debugging iframe and file serving issues..."

# Check if backend is running
echo "1. 🏥 Checking backend health..."
if curl -s http://localhost:3001/health > /dev/null; then
  echo "   ✅ Backend is running on port 3001"
else
  echo "   ❌ Backend not responding - start it with: cd backend && bun run dev"
  exit 1
fi

# Check if frontend is running
echo "2. 🌐 Checking frontend..."
if curl -s http://localhost:5173 > /dev/null; then
  echo "   ✅ Frontend is running on port 5173"
else
  echo "   ⚠️  Frontend not detected on port 5173"
fi

# Test file serving endpoint
echo "3. 📁 Testing file serving configuration..."
response=$(curl -s http://localhost:3001/test-file-serving)
if [[ $response == *"File serving is configured"* ]]; then
  echo "   ✅ File serving endpoint is working"
else
  echo "   ❌ File serving endpoint issue"
fi

# Check uploads directory
echo "4. 📂 Checking uploads directory..."
if [ -d "backend/uploads/plans" ]; then
  file_count=$(find backend/uploads/plans -type f | wc -l)
  echo "   ✅ Uploads directory exists with $file_count files"
  
  # List some example files
  if [ $file_count -gt 0 ]; then
    echo "   📄 Example files:"
    find backend/uploads/plans -type f -name "*.pdf" | head -3 | while read file; do
      filename=$(basename "$file")
      echo "      - $filename"
      echo "        URL: http://localhost:3001/uploads/plans/$filename"
    done
  fi
else
  echo "   ⚠️  Uploads directory not found"
fi

# Test CORS headers
echo "5. 🔗 Testing CORS headers..."
headers=$(curl -s -I http://localhost:3001/health | grep -i "access-control")
if [[ $headers == *"access-control-allow-origin"* ]]; then
  echo "   ✅ CORS headers are present"
else
  echo "   ❌ CORS headers missing"
fi

# Test specific file access (if available)
echo "6. 📋 Testing PDF file access..."
pdf_file=$(find backend/uploads/plans -name "*.pdf" | head -1)
if [ -n "$pdf_file" ]; then
  filename=$(basename "$pdf_file")
  echo "   🧪 Testing file: $filename"
  
  # Test direct access
  status=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:3001/uploads/plans/$filename")
  if [ "$status" = "200" ]; then
    echo "   ✅ File accessible via direct URL"
  else
    echo "   ❌ File access failed (HTTP $status)"
  fi
  
  # Check headers
  echo "   📋 Response headers:"
  curl -s -I "http://localhost:3001/uploads/plans/$filename" | grep -E "(Content-Type|X-Frame|Access-Control)"
else
  echo "   ⚠️  No PDF files found to test"
fi

echo ""
echo "🛠️  Common solutions if iframe still fails:"
echo "   1. Clear browser cache and reload"
echo "   2. Try a different browser (Chrome/Safari instead of Firefox)"
echo "   3. Use the 'Open in new tab' button in the PDF viewer"
echo "   4. Check browser console for specific error messages"
echo ""
echo "🔬 Advanced debugging:"
echo "   - Open browser DevTools → Network tab"
echo "   - Try to load a PDF and watch for failed requests"
echo "   - Look for CORS or X-Frame-Options errors in console"
echo ""

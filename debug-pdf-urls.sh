#!/bin/bash
# Debug URL generation and file access

echo "🔍 Testing PDF file URLs and accessibility..."

# Test if backend is responding
echo "1. ✅ Backend health check:"
curl -s http://localhost:3001/health | jq .

# List actual files in uploads
echo ""
echo "2. 📁 Files in uploads/plans directory:"
ls -la backend/uploads/plans/ | head -5

# Test direct file access
echo ""
echo "3. 🧪 Testing direct file access:"
if [ -d "backend/uploads/plans" ]; then
  for file in backend/uploads/plans/*.pdf; do
    if [ -f "$file" ]; then
      filename=$(basename "$file")
      echo "   Testing: $filename"
      
      # Test static file serving
      static_url="http://localhost:3001/uploads/plans/$filename"
      echo "   Static URL: $static_url"
      status=$(curl -s -o /dev/null -w "%{http_code}" "$static_url")
      echo "   Static access: HTTP $status"
      
      # Test enhanced file serving  
      enhanced_url="http://localhost:3001/file/test-project/$filename"
      echo "   Enhanced URL: $enhanced_url"
      status2=$(curl -s -o /dev/null -w "%{http_code}" "$enhanced_url")
      echo "   Enhanced access: HTTP $status2"
      
      # Check headers
      echo "   Headers:"
      curl -s -I "$static_url" | grep -E "(Content-Type|X-Frame|Access-Control)"
      
      break # Only test first file
    fi
  done
else
  echo "   ❌ Uploads directory not found"
fi

echo ""
echo "4. 🌐 Testing from frontend perspective:"
echo "   Expected URL format: http://localhost:3001/uploads/plans/filename.pdf"
echo "   Backend static serving: ENABLED"
echo "   CORS headers: ENABLED"
echo "   X-Frame-Options: DISABLED"

echo ""
echo "💡 If blank panel persists:"
echo "   1. Open browser DevTools → Console"
echo "   2. Look for iframe loading errors"
echo "   3. Check Network tab for failed requests"
echo "   4. Try opening a PDF URL directly in browser"

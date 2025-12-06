#!/bin/bash
# Quick test script to check if files are accessible

echo "🧪 Quick PDF accessibility test..."

# Test backend health
echo "1. Testing backend health:"
curl -s http://localhost:3001/health | head -c 200
echo ""

echo "2. Testing file serving configuration:"
curl -s http://localhost:3001/test-file-serving | head -c 300
echo ""

echo "3. Testing direct PDF access:"
# Get the first PDF file
pdf_file=$(ls backend/uploads/plans/*.pdf 2>/dev/null | head -1)
if [ -n "$pdf_file" ]; then
    filename=$(basename "$pdf_file")
    echo "   Found PDF: $filename"
    
    # Test direct access
    url="http://localhost:3001/uploads/plans/$filename"
    echo "   Testing URL: $url"
    
    # Check if accessible
    status=$(curl -s -o /dev/null -w "%{http_code}" "$url")
    echo "   HTTP Status: $status"
    
    # Check headers
    echo "   Headers:"
    curl -s -I "$url" | grep -E "(HTTP|Content-Type|Content-Length|Access-Control|X-Frame)"
    
    echo ""
    echo "💡 Try this URL in your browser: $url"
else
    echo "   ❌ No PDF files found in backend/uploads/plans/"
fi

echo ""
echo "4. Check browser DevTools:"
echo "   - Open http://localhost:5173"
echo "   - Select a PDF plan"
echo "   - Open DevTools (F12) → Console"
echo "   - Look for iframe or loading errors"

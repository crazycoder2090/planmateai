#!/bin/bash

echo "🧪 Testing PlanMate Backend API..."
echo "================================="

BASE_URL="http://localhost:3001"

# Test 1: Health Check
echo "🔍 Test 1: Health Check"
curl -s "$BASE_URL/health" | head -n 3
echo ""

# Test 2: API Registration
echo "🔍 Test 2: User Registration"
REGISTER_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}')

if echo "$REGISTER_RESPONSE" | grep -q "success"; then
  echo "✅ Registration successful"
else
  echo "⚠️  Registration failed (user may already exist)"
fi

# Test 3: Login
echo "🔍 Test 3: User Login"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@planmate.com","password":"admin123"}')

if echo "$LOGIN_RESPONSE" | grep -q "token"; then
  echo "✅ Login successful"
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
  echo "🎫 Token received: ${TOKEN:0:20}..."
else
  echo "❌ Login failed"
  echo "$LOGIN_RESPONSE"
fi

# Test 4: Protected Route
if [ ! -z "$TOKEN" ]; then
  echo "🔍 Test 4: Protected Route (Get Projects)"
  PROJECTS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/projects")
  
  if echo "$PROJECTS_RESPONSE" | grep -q "success"; then
    echo "✅ Protected route accessible"
  else
    echo "❌ Protected route failed"
  fi
fi

echo ""
echo "🎉 Backend API testing complete!"
echo "If all tests passed, your backend is working correctly."

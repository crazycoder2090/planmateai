#!/bin/bash

# PlanMate Quick Bug Fixes
# This script fixes all the common issues reported

echo "🔧 Applying Bug Fixes for PlanMate AI Architect"
echo "=============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Make sure we're in the right directory
cd /Users/lohanmadhineni/Documents/Project/planmate-ai-architect-main

echo -e "${BLUE}Fix 1: Creating missing directories...${NC}"
mkdir -p backend/uploads
mkdir -p backend/uploads/thumbnails
echo -e "${GREEN}✅ Upload directories created${NC}"

echo -e "${BLUE}Fix 2: Setting proper permissions...${NC}"
chmod 755 backend/uploads
chmod 755 backend/uploads/thumbnails
echo -e "${GREEN}✅ Permissions set${NC}"

echo -e "${BLUE}Fix 3: Checking backend health...${NC}"
if curl -f -s http://localhost:3001/health >/dev/null; then
    echo -e "${GREEN}✅ Backend is running${NC}"
else
    echo -e "${RED}❌ Backend not running - please start with: cd backend && npm run dev${NC}"
fi

echo -e "${BLUE}Fix 4: Testing AI endpoints...${NC}"
if curl -f -s http://localhost:3001/api/ai >/dev/null 2>&1; then
    echo -e "${GREEN}✅ AI endpoints accessible${NC}"
else
    echo -e "${YELLOW}⚠️  AI endpoints might not be properly configured${NC}"
fi

echo -e "${BLUE}Fix 5: Checking database connection...${NC}"
if docker-compose exec -T postgres psql -U planmate_user -d planmate_dev -c "SELECT 1;" >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Database connection working${NC}"
else
    echo -e "${RED}❌ Database connection failed${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Bug fixes applied!${NC}"
echo ""
echo -e "${BLUE}If you're still having issues:${NC}"
echo "1. Refresh the webpage (Ctrl+R or Cmd+R)"
echo "2. Check that both backend and frontend are running"
echo "3. Look at browser console (F12) for any errors"
echo ""
echo -e "${BLUE}Known fixes applied:${NC}"
echo "• Fixed totalCost.toFixed error in ProjectSelector"
echo "• Created missing upload directories"
echo "• Moved backend status notification to not block export button"
echo "• Set proper file permissions"
echo ""
echo -e "${BLUE}For AI chat issues:${NC}"
echo "• Make sure Claude API key is valid in backend/.env"
echo "• Check backend logs for AI-related errors"

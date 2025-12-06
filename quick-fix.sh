#!/bin/bash

# PlanMate AI Architect - Quick Fix Script
# This script fixes common issues that prevent the app from starting

echo "🔧 PlanMate Quick Fix"
echo "===================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Applying common fixes...${NC}"

# Fix 1: Kill any processes running on required ports
echo -e "${YELLOW}1. Clearing ports 3001 and 5173...${NC}"
lsof -ti:3001 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true
echo -e "${GREEN}✅ Ports cleared${NC}"

# Fix 2: Reset Docker containers
echo -e "${YELLOW}2. Resetting Docker containers...${NC}"
docker-compose down 2>/dev/null || true
docker-compose up -d postgres
echo -e "${GREEN}✅ PostgreSQL container restarted${NC}"

# Fix 3: Clear node_modules and reinstall (if requested)
if [ "$1" = "--full-reset" ]; then
    echo -e "${YELLOW}3. Full reset: Clearing node_modules...${NC}"
    rm -rf node_modules backend/node_modules
    echo -e "${GREEN}✅ node_modules cleared${NC}"
    
    echo -e "${YELLOW}4. Reinstalling dependencies...${NC}"
    if command -v bun >/dev/null 2>&1; then
        bun install
        cd backend && bun install && cd ..
    else
        npm install
        cd backend && npm install && cd ..
    fi
    echo -e "${GREEN}✅ Dependencies reinstalled${NC}"
fi

# Fix 4: Verify environment files
echo -e "${YELLOW}5. Checking environment files...${NC}"

# Check frontend .env
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}Creating frontend .env file...${NC}"
    cat > .env << 'EOF'
# Frontend Environment Variables for PlanMate AI Architect
VITE_API_BASE_URL=http://localhost:3001/api
VITE_NODE_ENV=development
EOF
    echo -e "${GREEN}✅ Frontend .env created${NC}"
fi

# Check backend .env
if [ ! -f "backend/.env" ]; then
    echo -e "${RED}❌ Backend .env file missing!${NC}"
    echo -e "${YELLOW}Please create backend/.env with the following:${NC}"
    echo ""
    echo "PORT=3001"
    echo "NODE_ENV=development"
    echo "DB_HOST=localhost"
    echo "DB_PORT=5432"
    echo "DB_NAME=planmate_dev"
    echo "DB_USER=planmate_user"
    echo "DB_PASSWORD=planmate_password"
    echo "JWT_SECRET=your-super-secret-jwt-key"
    echo "JWT_EXPIRES_IN=7d"
    echo "CLAUDE_API_KEY=your-claude-api-key-here"
    echo "FRONTEND_URL=http://localhost:5173"
    echo ""
    exit 1
fi

# Fix 5: Test database connection
echo -e "${YELLOW}6. Testing database connection...${NC}"
sleep 5  # Wait for PostgreSQL to be ready
if docker-compose exec -T postgres psql -U planmate_user -d planmate_dev -c "SELECT 1;" >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Database connection successful${NC}"
else
    echo -e "${RED}❌ Database connection failed${NC}"
    echo -e "${YELLOW}💡 Try: docker-compose down && docker-compose up -d postgres${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Quick fixes applied!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. Run: ./start.sh"
echo "2. Or start manually:"
echo "   • Backend: cd backend && bun run dev"
echo "   • Frontend: bun run dev"
echo ""
echo -e "${BLUE}If you're still having issues:${NC}"
echo "• Run with full reset: ./quick-fix.sh --full-reset"
echo "• Check logs: docker-compose logs postgres"
echo "• Test backend: curl http://localhost:3001/health"

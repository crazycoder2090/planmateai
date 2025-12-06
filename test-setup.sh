#!/bin/bash

# PlanMate AI Architect - Setup Validation Script
# This script helps identify and fix common setup issues

echo "🔧 PlanMate Setup Validation"
echo "============================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if port is in use
port_in_use() {
    lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1
}

echo -e "${BLUE}1. Checking Prerequisites...${NC}"

# Check Docker
if command_exists docker; then
    if docker info >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Docker is running${NC}"
    else
        echo -e "${RED}❌ Docker is not running. Please start Docker Desktop.${NC}"
        exit 1
    fi
else
    echo -e "${RED}❌ Docker is not installed${NC}"
    exit 1
fi

# Check Node.js
if command_exists node; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✅ Node.js ${NODE_VERSION}${NC}"
else
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi

# Check package manager
if command_exists bun; then
    BUN_VERSION=$(bun --version)
    echo -e "${GREEN}✅ Bun ${BUN_VERSION}${NC}"
    PACKAGE_MANAGER="bun"
elif command_exists npm; then
    NPM_VERSION=$(npm --version)
    echo -e "${YELLOW}⚠️  npm ${NPM_VERSION} (Bun recommended)${NC}"
    PACKAGE_MANAGER="npm"
else
    echo -e "${RED}❌ No package manager found${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}2. Checking Configuration Files...${NC}"

# Check frontend .env
if [ -f ".env" ]; then
    if grep -q "VITE_API_BASE_URL=http://localhost:3001/api" .env; then
        echo -e "${GREEN}✅ Frontend .env configured correctly${NC}"
    else
        echo -e "${YELLOW}⚠️  Frontend .env might need updating${NC}"
    fi
else
    echo -e "${RED}❌ Frontend .env file missing${NC}"
fi

# Check backend .env
if [ -f "backend/.env" ]; then
    if grep -q "PORT=3001" backend/.env && grep -q "CLAUDE_API_KEY=" backend/.env; then
        echo -e "${GREEN}✅ Backend .env configured${NC}"
    else
        echo -e "${YELLOW}⚠️  Backend .env might need updating${NC}"
    fi
else
    echo -e "${RED}❌ Backend .env file missing${NC}"
fi

echo ""
echo -e "${BLUE}3. Checking Port Availability...${NC}"

if port_in_use 5432; then
    echo -e "${GREEN}✅ PostgreSQL running on port 5432${NC}"
else
    echo -e "${YELLOW}⚠️  PostgreSQL not running on port 5432${NC}"
fi

if port_in_use 3001; then
    echo -e "${YELLOW}⚠️  Port 3001 (backend) is in use${NC}"
else
    echo -e "${GREEN}✅ Port 3001 (backend) available${NC}"
fi

if port_in_use 5173; then
    echo -e "${YELLOW}⚠️  Port 5173 (frontend) is in use${NC}"
else
    echo -e "${GREEN}✅ Port 5173 (frontend) available${NC}"
fi

echo ""
echo -e "${BLUE}4. Testing Database Connection...${NC}"

if docker-compose ps postgres | grep -q "Up"; then
    echo -e "${GREEN}✅ PostgreSQL container is running${NC}"
    
    # Test database connection
    if docker-compose exec -T postgres psql -U planmate_user -d planmate_dev -c "SELECT 1;" >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Database connection successful${NC}"
    else
        echo -e "${RED}❌ Database connection failed${NC}"
    fi
else
    echo -e "${RED}❌ PostgreSQL container not running${NC}"
    echo -e "${YELLOW}💡 Run: docker-compose up -d postgres${NC}"
fi

echo ""
echo -e "${BLUE}5. Checking Dependencies...${NC}"

# Check frontend dependencies
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${YELLOW}⚠️  Frontend dependencies not installed${NC}"
    echo -e "${YELLOW}💡 Run: bun install${NC}"
fi

# Check backend dependencies
if [ -d "backend/node_modules" ]; then
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${YELLOW}⚠️  Backend dependencies not installed${NC}"
    echo -e "${YELLOW}💡 Run: cd backend && bun install${NC}"
fi

echo ""
echo -e "${BLUE}6. Quick Health Check...${NC}"

# Test backend health if it's running
if port_in_use 3001; then
    if curl -f -s http://localhost:3001/health >/dev/null; then
        echo -e "${GREEN}✅ Backend health check passed${NC}"
    else
        echo -e "${RED}❌ Backend health check failed${NC}"
    fi
fi

echo ""
echo -e "${GREEN}🎉 Setup validation complete!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. Start database: docker-compose up -d postgres"
echo "2. Start backend: cd backend && bun run dev"
echo "3. Start frontend: bun run dev"
echo ""
echo -e "${BLUE}Helpful commands:${NC}"
echo "• Check backend health: curl http://localhost:3001/health"
echo "• View database logs: docker-compose logs postgres"
echo "• Reset database: docker-compose down && docker-compose up -d postgres"

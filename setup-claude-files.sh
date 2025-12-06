#!/bin/bash

# PlanMate AI Architect - Claude Files API Setup Script
# This script helps you set up the Claude Files API integration

echo "🚀 PlanMate Claude Files API Integration Setup"
echo "=============================================="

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

echo -e "${BLUE}Setting up Claude Files API integration...${NC}"

# Step 1: Install backend dependencies
echo -e "${BLUE}Step 1: Installing new backend dependencies...${NC}"
cd backend

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Backend package.json not found. Are you in the right directory?${NC}"
    exit 1
fi

# Install dependencies
if command_exists npm; then
    npm install
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${RED}❌ npm not found. Please install Node.js${NC}"
    exit 1
fi

# Step 2: Run database migration
echo -e "${BLUE}Step 2: Running database migration...${NC}"

# Check if database is running
if ! docker-compose ps postgres | grep -q "Up"; then
    echo -e "${YELLOW}⚠️ Starting PostgreSQL database...${NC}"
    cd ..
    docker-compose up -d postgres
    sleep 5
    cd backend
fi

# Run migration
if [ -f "run-migration.js" ]; then
    node run-migration.js
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Database migration completed${NC}"
    else
        echo -e "${RED}❌ Database migration failed${NC}"
        exit 1
    fi
else
    echo -e "${RED}❌ Migration script not found${NC}"
    exit 1
fi

# Step 3: Check Claude API configuration
echo -e "${BLUE}Step 3: Checking Claude API configuration...${NC}"

if grep -q "CLAUDE_API_KEY=sk-ant-" .env; then
    echo -e "${GREEN}✅ Claude API key found in .env${NC}"
else
    echo -e "${YELLOW}⚠️ Claude API key not found or incomplete${NC}"
    echo -e "${YELLOW}Please add your Claude API key to backend/.env:${NC}"
    echo -e "${YELLOW}CLAUDE_API_KEY=your-api-key-here${NC}"
fi

# Step 4: Install frontend dependencies
echo -e "${BLUE}Step 4: Installing frontend dependencies...${NC}"
cd ..

if [ -f "package.json" ]; then
    npm install
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${RED}❌ Frontend package.json not found${NC}"
    exit 1
fi

# Step 5: Create admin user (if needed)
echo -e "${BLUE}Step 5: Setting up admin user...${NC}"
cd backend

if [ -f "../setup-admin.js" ]; then
    echo -e "${YELLOW}Creating admin user...${NC}"
    cd ..
    node setup-admin.js
    cd backend
else
    echo -e "${YELLOW}⚠️ Admin setup script not found. You may need to create a user manually.${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Claude Files API integration setup complete!${NC}"
echo ""
echo -e "${BLUE}New Features Available:${NC}"
echo -e "  🤖 Chat with AI about specific plans"
echo -e "  📄 File-based conversations using Claude Files API"
echo -e "  🔄 Automatic plan upload to Claude for analysis"
echo -e "  💬 Enhanced AI responses with document context"
echo ""
echo -e "${BLUE}To start the application:${NC}"
echo -e "  1. ${YELLOW}cd backend && npm run dev${NC} (start backend)"
echo -e "  2. ${YELLOW}cd .. && npm run dev${NC} (start frontend in new terminal)"
echo ""
echo -e "${BLUE}New API Endpoints:${NC}"
echo -e "  📤 POST /api/ai/chat-with-plan/:planId"
echo -e "  📋 GET /api/ai/plan-upload-status/:planId"
echo -e "  🔄 POST /api/ai/bulk-upload-plans"
echo ""
echo -e "${BLUE}How to Use:${NC}"
echo -e "  1. Upload a plan (PDF, JPEG, PNG, WebP)"
echo -e "  2. Select the plan in the canvas"
echo -e "  3. Click '${YELLOW}Chat about Plan${NC}' button"
echo -e "  4. Ask questions about the specific plan"
echo ""
echo -e "${YELLOW}Note: Files are automatically uploaded to Claude Files API in the background${NC}"
echo -e "${YELLOW}after being uploaded to your project. This may take a few moments.${NC}"

cd ..

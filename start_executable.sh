#!/bin/bash

# PlanMate AI Architect - Quick Start Script
# This script helps you start both backend and frontend services

echo "🚀 PlanMate AI Architect - Quick Start"
echo "======================================"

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

echo -e "${BLUE}Checking prerequisites...${NC}"

# Check Docker
if ! command_exists docker; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker Desktop.${NC}"
    exit 1
fi

# Check if Docker is running
if ! docker info >/dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker Desktop.${NC}"
    exit 1
fi

# Check Node.js
if ! command_exists node; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+.${NC}"
    exit 1
fi

# Check Bun (preferred) or npm
if command_exists bun; then
    PACKAGE_MANAGER="bun"
    echo -e "${GREEN}✅ Using Bun as package manager${NC}"
elif command_exists npm; then
    PACKAGE_MANAGER="npm"
    echo -e "${YELLOW}⚠️  Using npm (Bun recommended for better performance)${NC}"
else
    echo -e "${RED}❌ No package manager found. Please install Bun or npm.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All prerequisites satisfied${NC}"
echo ""

# Step 1: Start Database
echo -e "${BLUE}Step 1: Starting PostgreSQL database...${NC}"
if docker-compose ps postgres | grep -q "Up"; then
    echo -e "${GREEN}✅ PostgreSQL is already running${NC}"
else
    docker-compose up -d postgres
    echo -e "${YELLOW}⏳ Waiting for PostgreSQL to be ready...${NC}"
    sleep 10
    
    # Check if postgres is ready
    if docker-compose ps postgres | grep -q "Up"; then
        echo -e "${GREEN}✅ PostgreSQL started successfully${NC}"
    else
        echo -e "${RED}❌ Failed to start PostgreSQL${NC}"
        exit 1
    fi
fi

# Step 2: Install Backend Dependencies
echo -e "${BLUE}Step 2: Installing backend dependencies...${NC}"
cd backend

if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing backend dependencies...${NC}"
    $PACKAGE_MANAGER install
    echo -e "${GREEN}✅ Backend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Backend dependencies already installed${NC}"
fi

# Step 3: Check Backend Environment
if [ ! -f ".env" ]; then
    echo -e "${RED}❌ Backend .env file not found${NC}"
    exit 1
fi

# Step 4: Start Backend
echo -e "${BLUE}Step 3: Starting backend server...${NC}"
if port_in_use 3001; then
    echo -e "${GREEN}✅ Backend is already running on port 3001${NC}"
else
    echo -e "${YELLOW}Starting backend server...${NC}"
    $PACKAGE_MANAGER run dev &
    BACKEND_PID=$!
    
    # Wait for backend to be ready
    sleep 5
    
    # Test backend health
    if curl -f -s http://localhost:3001/health >/dev/null; then
        echo -e "${GREEN}✅ Backend started successfully${NC}"
    else
        echo -e "${RED}❌ Backend failed to start${NC}"
        kill $BACKEND_PID 2>/dev/null
        exit 1
    fi
fi

# Step 5: Install Frontend Dependencies
echo -e "${BLUE}Step 4: Installing frontend dependencies...${NC}"
cd ..

if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing frontend dependencies...${NC}"
    $PACKAGE_MANAGER install
    echo -e "${GREEN}✅ Frontend dependencies installed${NC}"
else
    echo -e "${GREEN}✅ Frontend dependencies already installed${NC}"
fi

# Step 6: Start Frontend
echo -e "${BLUE}Step 5: Starting frontend development server...${NC}"
if port_in_use 5173; then
    echo -e "${GREEN}✅ Frontend is already running on port 5173${NC}"
else
    echo -e "${YELLOW}Starting frontend development server...${NC}"
    $PACKAGE_MANAGER run dev &
    FRONTEND_PID=$!
    
    sleep 3
    echo -e "${GREEN}✅ Frontend development server started${NC}"
fi

echo ""
echo -e "${GREEN}🎉 PlanMate AI Architect is ready!${NC}"
echo ""
echo -e "${BLUE}Services:${NC}"
echo -e "  📱 Frontend:  ${GREEN}http://localhost:5173${NC}"
echo -e "  🔧 Backend:   ${GREEN}http://localhost:3001${NC}"
echo -e "  🗄️  Database:  ${GREEN}localhost:5432${NC}"
echo -e "  🔍 pgAdmin:   ${GREEN}http://localhost:8080${NC} (optional)"
echo ""
echo -e "${BLUE}Default Login:${NC}"
echo -e "  📧 Email:     ${YELLOW}admin@planmate.com${NC}"
echo -e "  🔐 Password:  ${YELLOW}admin123${NC}"
echo ""
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}"

# Wait for user to stop
wait

#!/bin/bash

# MSME Smart Logistics Backend - Quick Start Script
# This script helps you quickly set up the backend services

echo "=== MSME Smart Logistics Backend - Quick Start ==="
echo ""

# Check if Node.js is installed
echo "Checking prerequisites..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✓ Node.js installed: $NODE_VERSION"
else
    echo "✗ Node.js not found. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check if PostgreSQL is installed
if command -v psql &> /dev/null; then
    PG_VERSION=$(psql --version)
    echo "✓ PostgreSQL installed: $PG_VERSION"
else
    echo "⚠ PostgreSQL not found. You'll need to install it manually."
    echo "  Mac: brew install postgresql@14"
    echo "  Linux: sudo apt install postgresql"
fi

echo ""
echo "=== Step 1: API Server Setup ==="

# API Server
cd api-server

if [ ! -f ".env" ]; then
    echo "Creating .env file from example..."
    cp .env.example .env
    echo "✓ .env file created. Please edit it with your database credentials."
    echo "  File location: backend/api-server/.env"
else
    echo "✓ .env file already exists"
fi

if [ ! -d "node_modules" ]; then
    echo "Installing API Server dependencies..."
    npm install
    echo "✓ Dependencies installed"
else
    echo "✓ Dependencies already installed"
fi

echo "Building API Server..."
npm run build
if [ $? -eq 0 ]; then
    echo "✓ API Server built successfully"
else
    echo "✗ API Server build failed"
    exit 1
fi

cd ..

echo ""
echo "=== Step 2: Agents Service Setup ==="

# Agents Service
cd agents-service

if [ ! -f ".env" ]; then
    echo "Creating .env file from example..."
    cp .env.example .env
    echo "✓ .env file created. Please edit it with your database credentials."
    echo "  File location: backend/agents-service/.env"
else
    echo "✓ .env file already exists"
fi

if [ ! -d "node_modules" ]; then
    echo "Installing Agents Service dependencies..."
    npm install
    echo "✓ Dependencies installed"
else
    echo "✓ Dependencies already installed"
fi

echo "Building Agents Service..."
npm run build
if [ $? -eq 0 ]; then
    echo "✓ Agents Service built successfully"
else
    echo "✗ Agents Service build failed"
    exit 1
fi

echo ""
echo "Testing agents..."
node test-agents.js
if [ $? -eq 0 ]; then
    echo "✓ All agents working correctly"
else
    echo "✗ Agents test failed"
fi

cd ..

echo ""
echo "=== Setup Complete! ==="
echo ""
echo "Next steps:"
echo "1. Set up PostgreSQL database:"
echo "   - Create database: createdb -U postgres msme_logistics"
echo "   - Run schema: psql -U postgres -d msme_logistics -f schema/logistics_core1.sql"
echo ""
echo "2. Update .env files with your database credentials:"
echo "   - backend/api-server/.env"
echo "   - backend/agents-service/.env"
echo ""
echo "3. Start the services:"
echo "   Terminal 1: cd api-server && npm run dev"
echo "   Terminal 2: cd agents-service && npm run dev"
echo ""
echo "4. Test the API:"
echo "   curl http://localhost:3000/health"
echo ""
echo "For detailed instructions, see: backend/SETUP_GUIDE.md"
echo ""

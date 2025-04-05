#!/bin/bash

# CertCop Development Server Script
# This script starts the CertCop application in development mode

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get the current directory
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

echo -e "${BLUE}=========================================${NC}"
echo -e "${BLUE}===== CertCop Development Server =======${NC}"
echo -e "${BLUE}=========================================${NC}"

# Kill any existing Next.js processes
pkill -f "node.*next" || true
echo -e "${YELLOW}Stopped any previously running Next.js servers${NC}"

# Check if port is specified
PORT=${PORT:-3000}

# Get server IP for display
IP_ADDRESS=$(hostname -I | awk '{print $1}')
if [ -z "$IP_ADDRESS" ]; then
  IP_ADDRESS="localhost"
fi

# Check MongoDB connection
echo -e "${YELLOW}Checking MongoDB connection...${NC}"
if command -v mongod &> /dev/null; then
  # Check if MongoDB is running
  if command -v systemctl &> /dev/null && ! systemctl is-active --quiet mongod; then
    echo -e "${YELLOW}MongoDB is installed but not running. Starting MongoDB...${NC}"
    sudo systemctl start mongod || true
  fi
else
  echo -e "${RED}Warning: MongoDB is not installed. The application may not work correctly.${NC}"
  echo -e "${YELLOW}Please run ./certcop.sh to install all dependencies.${NC}"
fi

# Update environment variables
export NEXT_PUBLIC_SITE_URL="http://$IP_ADDRESS:$PORT"
export NEXTAUTH_URL="http://$IP_ADDRESS:$PORT" 
export PORT=$PORT
export NODE_OPTIONS=--max_old_space_size=4096

# Check for .env.local file and update it if needed
if [ -f ".env.local" ]; then
  echo -e "${YELLOW}Updating .env.local with network settings for development...${NC}"
  
  # Update NEXT_PUBLIC_SITE_URL
  if grep -q "NEXT_PUBLIC_SITE_URL" .env.local; then
    sed -i "s|NEXT_PUBLIC_SITE_URL=.*|NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT|" .env.local
  else
    echo "NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT" >> .env.local
  fi
  
  # Update NEXTAUTH_URL
  if grep -q "NEXTAUTH_URL" .env.local; then
    sed -i "s|NEXTAUTH_URL=.*|NEXTAUTH_URL=http://$IP_ADDRESS:$PORT|" .env.local
  else
    echo "NEXTAUTH_URL=http://$IP_ADDRESS:$PORT" >> .env.local
  fi
  
  # Set NODE_ENV to development
  if grep -q "NODE_ENV" .env.local; then
    sed -i "s|NODE_ENV=.*|NODE_ENV=development|" .env.local
  else
    echo "NODE_ENV=development" >> .env.local
  fi
fi

# Display connection information
echo
echo -e "${GREEN}===== Starting CertCop Development Server =====${NC}"
echo -e "Server will be available at: ${YELLOW}http://$IP_ADDRESS:$PORT${NC}"
echo -e "Local access: ${YELLOW}http://localhost:$PORT${NC}"
echo -e "${GREEN}=============================================${NC}"
echo -e "${YELLOW}Use CTRL+C to stop the server when needed${NC}"
echo

# Check node_modules
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}Installing dependencies...${NC}"
  npm install
fi

# Ensure we have appropriate middleware and error handling
echo -e "${YELLOW}Checking for important components...${NC}"

# Check for proper error handling in key components
COMPONENTS_CHECKED=0
COMPONENTS_VERIFIED=0

if grep -q "Content-Type.*application/json" app/api/statistics/superadmin/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
fi

if grep -q "Content-Type.*application/json" app/api/statistics/visitors/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
fi

if grep -q "Content-Type.*application/json" app/api/users/online/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
fi

if grep -q "application/javascript.*charset=utf-8" middleware.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
fi

if [ $COMPONENTS_CHECKED -gt 0 ] && [ $COMPONENTS_VERIFIED -eq $COMPONENTS_CHECKED ]; then
  echo -e "${GREEN}✓ API error handling enhancements are in place.${NC}"
else
  echo -e "${YELLOW}Warning: Some API components may be missing proper error handling.${NC}"
  echo -e "${YELLOW}If you encounter 'Unexpected token <' errors, please ensure Content-Type headers${NC}"
  echo -e "${YELLOW}are properly set in all API responses.${NC}"
fi

# Start in development mode with the Next.js development server
echo -e "${GREEN}Starting development server...${NC}"
npm run dev -- -p $PORT
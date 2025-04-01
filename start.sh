#!/bin/bash

# CertCop Next.js Start Script (Production)
# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting CertCop in production mode...${NC}"

# Get server IP to display in the console
SERVER_IP=$(hostname -I | awk '{print $1}')
PORT=${PORT:-3000}

# Check Next.js version
NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)
echo -e "${YELLOW}Using Next.js version: ${NEXT_VERSION}${NC}"

# Set environment variables
export NEXT_PUBLIC_SITE_URL="http://$SERVER_IP:$PORT"
export NEXTAUTH_URL="http://$SERVER_IP:$PORT" 
export PORT=$PORT

# Start Next.js in production mode
echo -e "${GREEN}Starting server on http://$SERVER_IP:$PORT${NC}"
npm start
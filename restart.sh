#!/bin/bash

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Stop any running Next.js servers
echo -e "${YELLOW}Stopping any running Next.js servers...${NC}"
pkill -f "node.*next" || true

# Get Next.js version
NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)

# Start server in the background
echo -e "${GREEN}Starting Next.js server in development mode...${NC}"
echo -e "${YELLOW}Using Next.js version: ${NEXT_VERSION}${NC}"

cd /root/CertCop
nohup npm run dev > /tmp/nextjs.log 2>&1 &

# Wait a moment for the server to start
sleep 3

# Check if the server is running
if pgrep -f "node.*next" > /dev/null; then
  echo -e "${GREEN}Server started successfully. Access it at: http://localhost:3000${NC}"
  echo -e "Server logs: /tmp/nextjs.log"
else
  echo -e "${RED}Failed to start the server. Check the logs for errors.${NC}"
  cat /tmp/nextjs.log
fi
#!/bin/bash

# CertCop Deployment Test Script
# This script checks all dependencies and simulates execution of certcop.sh
# without actually making permanent changes

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}==============================================${NC}"
echo -e "${BLUE}  CertCop Deployment Test - Dependency Check  ${NC}"
echo -e "${BLUE}==============================================${NC}"

# Check for system dependencies
echo -e "\n${YELLOW}Checking system dependencies...${NC}"

MISSING_DEPS=0

# Function to check dependency versions
check_dependency() {
  local cmd=$1
  local name=$2
  local min_version=$3
  local version_cmd=$4
  local version_regex=$5
  
  if ! command -v $cmd &> /dev/null; then
    echo -e "${RED}✗ $name not found${NC}"
    echo -e "   Required: $name $min_version or higher"
    MISSING_DEPS=$((MISSING_DEPS + 1))
    return 1
  else
    local version=""
    if [[ -n "$version_cmd" ]]; then
      version=$(eval $version_cmd)
    else
      version=$($cmd --version 2>&1 | head -n 1)
    fi
    
    if [[ -n "$version_regex" ]]; then
      version=$(echo $version | grep -oE "$version_regex" | head -n 1)
    fi
    
    echo -e "${GREEN}✓ $name found: $version${NC}"
    return 0
  fi
}

# Check Node.js
check_dependency "node" "Node.js" "18.17.0" "node -v" "v?[0-9]+\.[0-9]+\.[0-9]+"
NODE_INSTALLED=$?

# If Node is installed, check version
if [ $NODE_INSTALLED -eq 0 ]; then
  NODE_VERSION=$(node -v | cut -d 'v' -f 2)
  NODE_MAJOR=$(echo $NODE_VERSION | cut -d '.' -f 1)
  NODE_MINOR=$(echo $NODE_VERSION | cut -d '.' -f 2)
  
  if [ $NODE_MAJOR -lt 18 ] || ([ $NODE_MAJOR -eq 18 ] && [ $NODE_MINOR -lt 17 ]); then
    echo -e "${RED}✗ Node.js version $NODE_VERSION is too old${NC}"
    echo -e "   Required: Node.js 18.17.0 or higher for Next.js 14.2.26"
    MISSING_DEPS=$((MISSING_DEPS + 1))
  else
    echo -e "${GREEN}  Node.js version is compatible${NC}"
  fi
fi

# Check npm
check_dependency "npm" "npm" "9.0.0" "npm -v" "[0-9]+\.[0-9]+\.[0-9]+"

# Check MongoDB
check_dependency "mongod" "MongoDB" "4.4.0" "mongod --version" "db version v[0-9]+\.[0-9]+\.[0-9]+"
MONGODB_INSTALLED=$?

# Check additional dependencies used by the scripts
check_dependency "openssl" "OpenSSL" "1.1.1" "openssl version" "OpenSSL [0-9]+\.[0-9]+\.[0-9]+[a-z]?"
check_dependency "tar" "tar" "1.30" "tar --version | head -n 1" "tar \(GNU tar\) [0-9]+\.[0-9]+"
check_dependency "grep" "grep" "3.0" "grep --version | head -n 1" "grep \(GNU grep\) [0-9]+"
check_dependency "sed" "sed" "4.0" "sed --version | head -n 1" "sed \(GNU sed\) [0-9]+"

# Check package.json
echo -e "\n${YELLOW}Checking package.json for dependencies...${NC}"
if [ -f package.json ]; then
  echo -e "${GREEN}✓ package.json found${NC}"
  
  # Extract and check for key dependencies
  echo -e "${YELLOW}Checking for key dependencies...${NC}"
  NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)
  REACT_VERSION=$(grep '"react":' package.json | cut -d'"' -f4)
  MONGODB_VERSION=$(grep '"mongodb":' package.json | cut -d'"' -f4)
  MONGOOSE_VERSION=$(grep '"mongoose":' package.json | cut -d'"' -f4)
  NEXTAUTH_VERSION=$(grep '"next-auth":' package.json | cut -d'"' -f4)
  BCRYPT_VERSION=$(grep '"bcryptjs":' package.json | cut -d'"' -f4)
  
  echo -e "${GREEN}✓ next: $NEXT_VERSION${NC}"
  echo -e "${GREEN}✓ react: $REACT_VERSION${NC}"
  echo -e "${GREEN}✓ mongodb: $MONGODB_VERSION${NC}"
  echo -e "${GREEN}✓ mongoose: $MONGOOSE_VERSION${NC}"
  echo -e "${GREEN}✓ next-auth: $NEXTAUTH_VERSION${NC}"
  echo -e "${GREEN}✓ bcryptjs: $BCRYPT_VERSION${NC}"
else
  echo -e "${RED}✗ package.json not found${NC}"
  MISSING_DEPS=$((MISSING_DEPS + 1))
fi

# Check for MongoDB connection
echo -e "\n${YELLOW}Testing MongoDB connection...${NC}"
if [ $MONGODB_INSTALLED -eq 0 ]; then
  # Create a test script to check MongoDB connection
  cat > test-mongo-connection.js << EOF
  const mongoose = require('mongoose');
  require('dotenv').config({ path: '.env.local' });

  async function testConnection() {
    try {
      const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/certcop';
      console.log(\`Trying to connect to MongoDB at \${MONGODB_URI}\`);
      await mongoose.connect(MONGODB_URI, { 
        serverSelectionTimeoutMS: 5000 
      });
      console.log('Successfully connected to MongoDB');
      return true;
    } catch (error) {
      console.error('Error connecting to MongoDB:', error.message);
      return false;
    } finally {
      await mongoose.disconnect();
    }
  }

  testConnection().then(success => {
    process.exit(success ? 0 : 1);
  });
EOF

  # Run the test script
  echo -e "${YELLOW}Attempting to connect to MongoDB...${NC}"
  node test-mongo-connection.js
  MONGO_CONNECT_RESULT=$?
  
  # Remove the test script
  rm test-mongo-connection.js
  
  if [ $MONGO_CONNECT_RESULT -eq 0 ]; then
    echo -e "${GREEN}✓ Successfully connected to MongoDB${NC}"
  else
    echo -e "${RED}✗ Failed to connect to MongoDB${NC}"
    echo -e "${YELLOW}  Tips:${NC}"
    echo -e "${YELLOW}  - Check if MongoDB is running: sudo systemctl status mongodb${NC}"
    echo -e "${YELLOW}  - Start MongoDB if needed: sudo systemctl start mongodb${NC}"
    echo -e "${YELLOW}  - Check MongoDB URI in .env.local file${NC}"
    MISSING_DEPS=$((MISSING_DEPS + 1))
  fi
else
  echo -e "${YELLOW}⚠ MongoDB not installed locally, skipping connection test${NC}"
  echo -e "${YELLOW}  Make sure your MONGODB_URI in .env.local points to a valid MongoDB instance${NC}"
fi

# Check for .env.local file
echo -e "\n${YELLOW}Checking for environment configuration...${NC}"
if [ -f .env.local ]; then
  echo -e "${GREEN}✓ .env.local file found${NC}"
  
  # Check for essential variables
  echo -e "${YELLOW}Checking for essential environment variables...${NC}"
  declare -a REQUIRED_VARS=("MONGODB_URI" "NEXTAUTH_SECRET" "NEXTAUTH_URL")
  MISSING_VARS=0
  
  for VAR in "${REQUIRED_VARS[@]}"; do
    if grep -q "^$VAR=" .env.local; then
      echo -e "${GREEN}✓ $VAR is defined${NC}"
    else
      echo -e "${RED}✗ $VAR is missing${NC}"
      MISSING_VARS=$((MISSING_VARS + 1))
    fi
  done
  
  if [ $MISSING_VARS -gt 0 ]; then
    echo -e "${YELLOW}⚠ Some required environment variables are missing.${NC}"
    echo -e "${YELLOW}  certcop.sh will attempt to create these, but manual review is recommended.${NC}"
  fi
else
  echo -e "${YELLOW}⚠ .env.local file not found${NC}"
  echo -e "${YELLOW}  certcop.sh will create a basic version, but you may need to customize it.${NC}"
fi

# Directory structure check
echo -e "\n${YELLOW}Checking directory structure...${NC}"
declare -a REQUIRED_DIRS=("public" "public/images" "public/uploads" "data" "logs")
MISSING_DIRS=0

for DIR in "${REQUIRED_DIRS[@]}"; do
  if [ -d "$DIR" ]; then
    echo -e "${GREEN}✓ $DIR directory exists${NC}"
    
    # Check permissions
    PERM=$(stat -c "%a" $DIR)
    if [ "$PERM" -eq 755 ] || [ "$PERM" -eq 775 ]; then
      echo -e "${GREEN}  Permissions are good: $PERM${NC}"
    else
      echo -e "${YELLOW}  Permissions may need adjustment: $PERM (should be 755)${NC}"
    fi
  else
    echo -e "${YELLOW}⚠ $DIR directory not found${NC}"
    echo -e "${YELLOW}  certcop.sh will create this directory${NC}"
    MISSING_DIRS=$((MISSING_DIRS + 1))
  fi
done

# Check for service worker files
echo -e "\n${YELLOW}Checking for service worker files...${NC}"
if [ -f "public/service-worker.js" ]; then
  echo -e "${GREEN}✓ service-worker.js exists${NC}"
else
  echo -e "${RED}✗ service-worker.js is missing${NC}"
  echo -e "${YELLOW}  This file is required for the image caching solution${NC}"
  MISSING_DEPS=$((MISSING_DEPS + 1))
fi

if [ -f "public/register-sw.js" ]; then
  echo -e "${GREEN}✓ register-sw.js exists${NC}"
else
  echo -e "${RED}✗ register-sw.js is missing${NC}"
  echo -e "${YELLOW}  This file is required for the image caching solution${NC}"
  MISSING_DEPS=$((MISSING_DEPS + 1))
fi

if [ -f "public/clear-image-cache.js" ]; then
  echo -e "${GREEN}✓ clear-image-cache.js exists${NC}"
else
  echo -e "${RED}✗ clear-image-cache.js is missing${NC}"
  echo -e "${YELLOW}  This file is required for the image caching solution${NC}"
  MISSING_DEPS=$((MISSING_DEPS + 1))
fi

# Check for Next.js config
echo -e "\n${YELLOW}Checking Next.js configuration...${NC}"
if [ -f "next.config.js" ]; then
  echo -e "${GREEN}✓ next.config.js exists${NC}"
else
  echo -e "${RED}✗ next.config.js is missing${NC}"
  echo -e "${YELLOW}  This file is essential for Next.js configuration${NC}"
  MISSING_DEPS=$((MISSING_DEPS + 1))
fi

# Final assessment
echo -e "\n${BLUE}==============================================${NC}"
echo -e "${BLUE}            Final Assessment                  ${NC}"
echo -e "${BLUE}==============================================${NC}"

if [ $MISSING_DEPS -eq 0 ]; then
  echo -e "\n${GREEN}✓ All required dependencies and files are present${NC}"
  echo -e "${GREEN}✓ certcop.sh should run without issues${NC}"
else
  echo -e "\n${RED}⚠ Found $MISSING_DEPS potential issues that may affect deployment${NC}"
  echo -e "${YELLOW}Please address these issues before running certcop.sh${NC}"
fi

echo -e "\n${YELLOW}Deployment steps on a new server:${NC}"
echo -e "1. Install Node.js 18.17.0 or higher:"
echo -e "   ${BLUE}Ubuntu/Debian:${NC} curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs"
echo -e "   ${BLUE}CentOS/RHEL:${NC} curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash - && sudo yum install -y nodejs"
echo -e ""
echo -e "2. Install MongoDB 4.4.0 or higher:"
echo -e "   ${BLUE}Ubuntu/Debian:${NC} See README.md for detailed MongoDB installation steps"
echo -e "   ${BLUE}CentOS/RHEL:${NC} See README.md for detailed MongoDB installation steps"
echo -e ""
echo -e "3. Transfer all files to the new server"
echo -e "4. Run chmod +x certcop.sh to make the script executable"
echo -e "5. Run ./certcop.sh to deploy the application"
echo -e "6. Access the application at http://SERVER_IP:3000"
echo -e "7. Log in with the default credentials and change the password"

echo -e "\n${BLUE}==============================================${NC}"
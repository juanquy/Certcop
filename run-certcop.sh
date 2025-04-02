#!/bin/bash

# Get the current directory
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Setting up CertCop for network deployment...${NC}"
echo "================================================"

# Get IP address
IP_ADDRESS=$(hostname -I | awk '{print $1}')
PORT=${PORT:-3000}

if [ -z "$IP_ADDRESS" ]; then
  echo -e "${RED}Error: Could not determine local IP address.${NC}"
  exit 1
fi

# Check if .env.local exists
if [ ! -f .env.local ]; then
  echo -e "${YELLOW}No .env.local file found. Creating from .env.example...${NC}"
  
  if [ -f .env.example ]; then
    cp .env.example .env.local
    echo -e "${GREEN}Created .env.local from template.${NC}"
  else
    echo "No .env.example file found. Creating minimal .env.local..."
    cat > .env.local << EOF
MONGODB_URI=mongodb://localhost:27017/certcop
NEXTAUTH_SECRET=$(openssl rand -base64 32)
NEXTAUTH_URL=http://$IP_ADDRESS:$PORT
NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT
PORT=$PORT
EOF
    echo -e "${GREEN}Created minimal .env.local with random secret.${NC}"
  fi
else
  # Update existing .env.local with network settings
  echo -e "${YELLOW}Updating .env.local with network settings...${NC}"
  
  # Check if NEXT_PUBLIC_SITE_URL is already defined
  if grep -q "NEXT_PUBLIC_SITE_URL" .env.local; then
    # Update existing entry
    sed -i "s|NEXT_PUBLIC_SITE_URL=.*|NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT|" .env.local
  else
    # Add new entry
    echo "NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT" >> .env.local
  fi
  
  # Check if NEXTAUTH_URL is already defined
  if grep -q "NEXTAUTH_URL" .env.local; then
    # Update existing entry
    sed -i "s|NEXTAUTH_URL=.*|NEXTAUTH_URL=http://$IP_ADDRESS:$PORT|" .env.local
  else
    # Add new entry
    echo "NEXTAUTH_URL=http://$IP_ADDRESS:$PORT" >> .env.local
  fi
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}Node modules not found. Installing dependencies...${NC}"
  npm install
  npm install dotenv --save
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to install dependencies. Please run 'npm install' manually.${NC}"
    exit 1
  fi
fi

# Check if .next directory exists (build files)
if [ ! -d ".next" ]; then
  echo -e "${YELLOW}Build files not found. Building application...${NC}"
  npm run build
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to build application. Please run 'npm run build' manually.${NC}"
    exit 1
  fi
fi

echo -e "${GREEN}Starting CertCop on http://$IP_ADDRESS:$PORT${NC}"
echo "================================================"
echo "Your CertCop instance will be accessible on the network at this address."
echo "Make sure your firewall allows connections to port $PORT."
echo "================================================"

# Export the environment variables
export NEXT_PUBLIC_SITE_URL="http://$IP_ADDRESS:$PORT"
export NEXTAUTH_URL="http://$IP_ADDRESS:$PORT"
export PORT=$PORT

# Check Next.js version
NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)
echo -e "${YELLOW}Using Next.js version: ${NEXT_VERSION}${NC}"

# Check for admin user and create if needed
echo -e "${YELLOW}Checking for admin users...${NC}"

# Default admin credentials (can be overridden with environment variables)
ADMIN_EMAIL=${ADMIN_EMAIL:-"admin@certcop.com"}
ADMIN_PASSWORD=${ADMIN_PASSWORD:-"Admin@1234"}
ADMIN_FIRST_NAME=${ADMIN_FIRST_NAME:-"System"}
ADMIN_LAST_NAME=${ADMIN_LAST_NAME:-"Administrator"}

cat > create-admin-temp.js << EOF
// Temporary script to create an admin user if none exists
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

async function main() {
  try {
    // MongoDB connection
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/certcop';
    await mongoose.connect(MONGODB_URI);
    
    // Define User schema (simplified)
    const UserSchema = new mongoose.Schema({
      email: { type: String, required: true, unique: true, lowercase: true },
      password: { type: String, required: true },
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      role: { type: String, enum: ['user', 'admin', 'superadmin'], default: 'user' },
      isActive: { type: Boolean, default: true },
      plan: { type: String, enum: ['free', 'basic', 'pro', 'enterprise'], default: 'free' },
    }, { timestamps: true });
    
    const User = mongoose.models.User || mongoose.model('User', UserSchema);
    
    // Check if any admin exists
    const adminCount = await User.countDocuments({ role: { \$in: ['admin', 'superadmin'] } });
    
    if (adminCount > 0) {
      console.log('Admin user already exists');
      return;
    }
    
    // Check if the email is already in use
    const existingUser = await User.findOne({ email: '${ADMIN_EMAIL}' });
    if (existingUser) {
      if (existingUser.role !== 'admin' && existingUser.role !== 'superadmin') {
        existingUser.role = 'superadmin';
        await existingUser.save();
        console.log(\`Existing user \${existingUser.email} promoted to superadmin\`);
      }
      return;
    }
    
    // Create new admin
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('${ADMIN_PASSWORD}', salt);
    
    const adminUser = new User({
      email: '${ADMIN_EMAIL}',
      password: hashedPassword,
      firstName: '${ADMIN_FIRST_NAME}',
      lastName: '${ADMIN_LAST_NAME}',
      role: 'superadmin',
      isActive: true,
      plan: 'enterprise',
    });
    
    await adminUser.save();
    console.log(\`Admin user created successfully: \${adminUser.email}\`);
    
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
  
  process.exit(0);
}

main();
EOF

# Run the script
node create-admin-temp.js
ADMIN_RESULT=$?

# Remove the temporary script
rm create-admin-temp.js

if [ $ADMIN_RESULT -eq 0 ]; then
  echo -e "${GREEN}✓ Admin user check completed${NC}"
else
  echo -e "${RED}Failed to set up admin user. You may need to create one manually.${NC}"
fi

# Check if we're running in development or production
if [ -z "$NODE_ENV" ]; then
  # Default to production if NODE_ENV is not set
  NODE_ENV="production"
fi

if [ "$NODE_ENV" = "development" ]; then
  # Start in development mode
  echo -e "${YELLOW}Starting in DEVELOPMENT mode${NC}"
  npm run dev
else
  # Start in production mode
  echo -e "${GREEN}Starting in PRODUCTION mode${NC}"
  npm start
fi
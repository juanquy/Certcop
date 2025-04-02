#!/bin/bash

# CertCop Next.js Start Script (Production)
# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting CertCop in production mode...${NC}"

# Kill any existing Next.js processes
pkill -f "node.*next" || true
echo -e "${YELLOW}Stopped any previously running Next.js servers${NC}"

# Get server IP to display in the console
SERVER_IP=$(hostname -I | awk '{print $1}')
PORT=${PORT:-3000}

# Check Next.js version
NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)
echo -e "${YELLOW}Using Next.js version: ${NEXT_VERSION}${NC}"

# Create admin user if needed
echo -e "${YELLOW}Checking for admin users...${NC}"

# Default admin credentials (can be overridden with environment variables)
ADMIN_EMAIL=${ADMIN_EMAIL:-"admin@certcop.com"}
ADMIN_PASSWORD=${ADMIN_PASSWORD:-"Admin@1234"}
ADMIN_FIRST_NAME=${ADMIN_FIRST_NAME:-"System"}
ADMIN_LAST_NAME=${ADMIN_LAST_NAME:-"Administrator"}

# Create a temporary script to check/create admin user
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

# Set environment variables
export NEXT_PUBLIC_SITE_URL="http://$SERVER_IP:$PORT"
export NEXTAUTH_URL="http://$SERVER_IP:$PORT" 
export PORT=$PORT

# Start Next.js in production mode
echo -e "${GREEN}Starting server on http://$SERVER_IP:$PORT${NC}"
npm start
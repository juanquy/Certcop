#!/bin/bash

# CertCop Deployment Script
# This script prepares and deploys the CertCop application to any environment

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}CertCop Deployment Script${NC}"
echo "================================================"
echo

# Function to check if a command exists
command_exists() {
  command -v "$1" >/dev/null 2>&1
}

# Check for required dependencies
echo -e "${YELLOW}Checking dependencies...${NC}"

MISSING_DEPS=0

# Check for Node.js
if ! command_exists node; then
  echo -e "${RED}Node.js is not installed. Please install Node.js 18.17.0 or later.${NC}"
  MISSING_DEPS=1
else
  NODE_VERSION=$(node -v | cut -d 'v' -f 2)
  NODE_MAJOR=$(echo $NODE_VERSION | cut -d '.' -f 1)
  NODE_MINOR=$(echo $NODE_VERSION | cut -d '.' -f 2)
  
  if [ $NODE_MAJOR -lt 18 ] || ([ $NODE_MAJOR -eq 18 ] && [ $NODE_MINOR -lt 17 ]); then
    echo -e "${RED}Node.js version $NODE_VERSION is too old. Please upgrade to Node.js 18.17.0 or higher.${NC}"
    echo -e "${RED}Next.js 14.2.26 requires Node.js 18.17.0 or higher for optimal performance.${NC}"
    MISSING_DEPS=1
  else
    echo -e "${GREEN}✓ Node.js version $NODE_VERSION${NC}"
  fi
fi

# Check for npm
if ! command_exists npm; then
  echo -e "${RED}npm is not installed.${NC}"
  MISSING_DEPS=1
else
  NPM_VERSION=$(npm -v)
  echo -e "${GREEN}✓ npm version $NPM_VERSION${NC}"
fi

# Check for MongoDB
if ! command_exists mongod; then
  echo -e "${YELLOW}⚠ MongoDB is not installed locally. Make sure MongoDB is accessible from your environment.${NC}"
else
  MONGO_VERSION=$(mongod --version | grep "db version" | sed 's/db version v//')
  echo -e "${GREEN}✓ MongoDB version $MONGO_VERSION${NC}"
fi

if [ $MISSING_DEPS -eq 1 ]; then
  echo -e "${RED}Please install the missing dependencies and try again.${NC}"
  exit 1
fi

echo -e "\n${YELLOW}Setting up environment...${NC}"

# Create .env.local if it doesn't exist
if [ ! -f .env.local ]; then
  if [ -f .env.example ]; then
    cp .env.example .env.local
    echo -e "${GREEN}Created .env.local from template.${NC}"
    echo -e "${YELLOW}Please edit .env.local with your specific configuration before continuing.${NC}"
    
    # Prompt user to edit the .env.local file
    read -p "Press Enter to continue after editing .env.local (or Ctrl+C to abort)..."
  else
    echo -e "${RED}No .env.example file found. Please create .env.local manually.${NC}"
    exit 1
  fi
fi

# Create necessary directories
echo -e "\n${YELLOW}Creating required directories...${NC}"
mkdir -p public/images
mkdir -p .next
mkdir -p data
mkdir -p logs

# Set proper permissions
chmod -R 755 public
chmod -R 755 .next
chmod -R 755 data
chmod -R 755 logs

echo -e "${GREEN}✓ Directories created and permissions set${NC}"

# Install dependencies
echo -e "\n${YELLOW}Installing dependencies...${NC}"
npm install
npm install dotenv recharts --save

# Check if installation succeeded
if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to install dependencies. Check npm log for details.${NC}"
  exit 1
else
  echo -e "${GREEN}✓ Dependencies installed successfully${NC}"
fi

# Build the application
echo -e "\n${YELLOW}Building the application...${NC}"
npm run build

# Check if build succeeded
if [ $? -ne 0 ]; then
  echo -e "${RED}Build failed. Check the error messages above.${NC}"
  exit 1
else
  echo -e "${GREEN}✓ Application built successfully${NC}"
fi

# Set up for LAN access if needed
echo -e "\n${YELLOW}Would you like to configure CertCop for LAN access? (y/n)${NC}"
read -p ">" answer

if [[ "$answer" == "y" || "$answer" == "Y" ]]; then
  # Run the LAN setup script
  ./lan-setup.sh
  
  # Check if it succeeded
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to configure LAN access. Check the error messages above.${NC}"
  else
    echo -e "${GREEN}✓ LAN access configured successfully${NC}"
  fi
fi

# Create a startup script that gets the right IP address
echo -e "\n${YELLOW}Creating portable startup script...${NC}"

cat > run-certcop.sh << 'EOF'
#!/bin/bash

# Get the current directory
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Get IP address
IP_ADDRESS=$(hostname -I | awk '{print $1}')
PORT=${PORT:-3000}

echo "Starting CertCop on http://$IP_ADDRESS:$PORT"

# Export the environment variables
export NEXT_PUBLIC_SITE_URL="http://$IP_ADDRESS:$PORT"
export NEXTAUTH_URL="http://$IP_ADDRESS:$PORT"
export PORT=$PORT

# Start the server
npm start
EOF

chmod +x run-certcop.sh
echo -e "${GREEN}✓ Created portable startup script: run-certcop.sh${NC}"

# Check if MongoDB is running and set up the admin user
echo -e "\n${YELLOW}Checking for admin user in the database...${NC}"

# Default admin credentials (can be overridden with environment variables)
ADMIN_EMAIL=${ADMIN_EMAIL:-"admin@certcop.com"}
ADMIN_PASSWORD=${ADMIN_PASSWORD:-"Admin@1234"}
ADMIN_FIRST_NAME=${ADMIN_FIRST_NAME:-"System"}
ADMIN_LAST_NAME=${ADMIN_LAST_NAME:-"Administrator"}

cat > create-admin-temp.js << EOF
// Temporary script to create an admin user
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

async function main() {
  try {
    // MongoDB connection
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/certcop';
    await mongoose.connect(MONGODB_URI);
    console.log('✓ Connected to MongoDB');
    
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
      console.log('✓ Admin user already exists');
      return;
    }
    
    // Check if the email is already in use
    const existingUser = await User.findOne({ email: '${ADMIN_EMAIL}' });
    if (existingUser) {
      if (existingUser.role !== 'admin' && existingUser.role !== 'superadmin') {
        existingUser.role = 'superadmin';
        await existingUser.save();
        console.log(\`✓ Existing user \${existingUser.email} promoted to superadmin\`);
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
    console.log(\`✓ Admin user created: \${adminUser.email}\`);
    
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
  echo -e "${YELLOW}Default admin credentials:${NC}"
  echo -e "  Email: ${ADMIN_EMAIL}"
  echo -e "  Password: ${ADMIN_PASSWORD}"
  echo -e "${RED}IMPORTANT: Change this password after first login!${NC}"
else
  echo -e "${RED}Failed to set up admin user. You may need to create one manually.${NC}"
fi

# Create a backup archive
echo -e "\n${YELLOW}Would you like to create a portable archive of CertCop? (y/n)${NC}"
read -p ">" answer

if [[ "$answer" == "y" || "$answer" == "Y" ]]; then
  TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
  ARCHIVE_NAME="certcop_$TIMESTAMP.tar.gz"
  
  echo -e "${YELLOW}Creating portable archive...${NC}"
  tar -czf "$ARCHIVE_NAME" --exclude=node_modules --exclude=.next --exclude=.git .
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to create archive.${NC}"
  else
    echo -e "${GREEN}✓ Created portable archive: $ARCHIVE_NAME${NC}"
    echo -e "${YELLOW}To deploy on another system:${NC}"
    echo "  1. Extract the archive: tar -xzf $ARCHIVE_NAME"
    echo "  2. Run setup.sh to install dependencies"
    echo "  3. Run run-certcop.sh to start the server"
  fi
fi

echo
echo -e "${GREEN}CertCop deployment completed successfully!${NC}"
echo "================================================"
echo
echo "To start the application, run:"
echo "  ./run-certcop.sh"
echo
echo "The application will be available at:"
echo "  http://localhost:3000 (local access)"
echo "  http://YOUR_IP_ADDRESS:3000 (LAN access if configured)"
echo
echo "Happy certificate managing! 🔒✓"
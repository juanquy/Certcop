#!/bin/bash

# CertCop Complete Deployment Script
# This script handles the complete deployment process including:
# - Installing Node.js and MongoDB
# - Setting up environment variables
# - Installing dependencies and building the application
# - Creating the initial admin user
# - Starting the application server

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get the current directory
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}===== CertCop Complete Deployment =======${NC}"
echo -e "${GREEN}=========================================${NC}"

# Detect OS type
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS_NAME=$ID
    OS_VERSION=$VERSION_ID
    echo -e "${BLUE}Detected OS: $OS_NAME $OS_VERSION${NC}"
else
    echo -e "${YELLOW}Cannot determine OS type. Will assume dependencies are installed manually.${NC}"
    OS_NAME="unknown"
fi

# Function to check if a command exists
command_exists() {
    command -v "$1" &> /dev/null
}

# Function to install Node.js
install_nodejs() {
    echo -e "${YELLOW}Installing Node.js 18.x...${NC}"
    
    if ! command_exists curl; then
        echo -e "${YELLOW}curl is not installed. Installing curl...${NC}"
        if [[ "$OS_NAME" == "ubuntu" || "$OS_NAME" == "debian" ]]; then
            sudo apt-get update
            sudo apt-get install -y curl
        elif [[ "$OS_NAME" == "centos" || "$OS_NAME" == "rhel" || "$OS_NAME" == "fedora" ]]; then
            sudo yum install -y curl
        else
            echo -e "${RED}Cannot install curl automatically on this OS. Please install manually.${NC}"
            return 1
        fi
    fi
    
    if [[ "$OS_NAME" == "ubuntu" || "$OS_NAME" == "debian" ]]; then
        # Ubuntu/Debian
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
    elif [[ "$OS_NAME" == "centos" || "$OS_NAME" == "rhel" || "$OS_NAME" == "fedora" ]]; then
        # CentOS/RHEL/Fedora
        curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
        sudo yum install -y nodejs
    else
        echo -e "${RED}Unsupported OS for automatic Node.js installation.${NC}"
        echo -e "${YELLOW}Please install Node.js 18.x manually and run this script again.${NC}"
        return 1
    fi
    
    # Verify installation
    if command_exists node; then
        NODE_VERSION=$(node -v)
        echo -e "${GREEN}✓ Node.js installed successfully: $NODE_VERSION${NC}"
        return 0
    else
        echo -e "${RED}Failed to install Node.js.${NC}"
        return 1
    fi
}

# Function to install MongoDB
install_mongodb() {
    echo -e "${YELLOW}Installing MongoDB 4.4...${NC}"
    
    if [[ "$OS_NAME" == "ubuntu" || "$OS_NAME" == "debian" ]]; then
        # Ubuntu/Debian
        wget -qO - https://www.mongodb.org/static/pgp/server-4.4.asc | sudo apt-key add -
        if [[ "$OS_NAME" == "ubuntu" && "$OS_VERSION" == "20.04" ]]; then
            echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
        elif [[ "$OS_NAME" == "ubuntu" && "$OS_VERSION" == "18.04" ]]; then
            echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu bionic/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
        elif [[ "$OS_NAME" == "debian" && "$OS_VERSION" == "10" ]]; then
            echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/debian buster/mongodb-org/4.4 main" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
        else
            echo -e "${YELLOW}Unsupported Ubuntu/Debian version. Using default MongoDB repository.${NC}"
            echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
        fi
        sudo apt-get update
        sudo apt-get install -y mongodb-org
        sudo systemctl start mongod
        sudo systemctl enable mongod
    elif [[ "$OS_NAME" == "centos" || "$OS_NAME" == "rhel" || "$OS_NAME" == "fedora" ]]; then
        # CentOS/RHEL/Fedora
        cat <<EOF | sudo tee /etc/yum.repos.d/mongodb-org-4.4.repo
[mongodb-org-4.4]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/$OS_VERSION/mongodb-org/4.4/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-4.4.asc
EOF
        sudo yum install -y mongodb-org
        sudo systemctl start mongod
        sudo systemctl enable mongod
    else
        echo -e "${RED}Unsupported OS for automatic MongoDB installation.${NC}"
        echo -e "${YELLOW}Please install MongoDB 4.4 manually and run this script again.${NC}"
        return 1
    fi
    
    # Verify installation
    if command_exists mongod; then
        echo -e "${GREEN}✓ MongoDB installed successfully${NC}"
        # Wait for MongoDB to start
        echo -e "${YELLOW}Waiting for MongoDB to start...${NC}"
        sleep 5
        if systemctl is-active --quiet mongod; then
            echo -e "${GREEN}✓ MongoDB service is running${NC}"
            return 0
        else
            echo -e "${RED}MongoDB service is not running. Attempting to start...${NC}"
            sudo systemctl start mongod
            sleep 3
            if systemctl is-active --quiet mongod; then
                echo -e "${GREEN}✓ MongoDB service started successfully${NC}"
                return 0
            else
                echo -e "${RED}Failed to start MongoDB service.${NC}"
                return 1
            fi
        fi
    else
        echo -e "${RED}Failed to install MongoDB.${NC}"
        return 1
    fi
}

# Check and install Node.js if needed
if ! command_exists node; then
    echo -e "${YELLOW}Node.js not found. Installing...${NC}"
    if ! install_nodejs; then
        echo -e "${RED}Failed to install Node.js. Please install manually and run this script again.${NC}"
        exit 1
    fi
else
    # Check Node.js version
    NODE_VERSION=$(node -v)
    NODE_MAJOR=$(echo $NODE_VERSION | cut -d 'v' -f 2 | cut -d '.' -f 1)
    NODE_MINOR=$(echo $NODE_VERSION | cut -d 'v' -f 2 | cut -d '.' -f 2)
    
    if [ "$NODE_MAJOR" -lt 18 ] || ([ "$NODE_MAJOR" -eq 18 ] && [ "$NODE_MINOR" -lt 17 ]); then
        echo -e "${YELLOW}Node.js version $NODE_VERSION is too old for Next.js 14.2.26.${NC}"
        echo -e "${YELLOW}Installing Node.js 18.x...${NC}"
        if ! install_nodejs; then
            echo -e "${RED}Failed to install Node.js 18.x. Please install manually and run this script again.${NC}"
            exit 1
        fi
    else
        echo -e "${GREEN}✓ Node.js $NODE_VERSION is compatible${NC}"
    fi
fi

# Check and install MongoDB if needed
if ! command_exists mongod; then
    echo -e "${YELLOW}MongoDB not found. Installing...${NC}"
    if ! install_mongodb; then
        echo -e "${RED}Failed to install MongoDB. Please install manually and run this script again.${NC}"
        exit 1
    fi
else
    # Check if MongoDB is running
    if command_exists systemctl && ! systemctl is-active --quiet mongod; then
        echo -e "${YELLOW}MongoDB is installed but not running. Starting MongoDB...${NC}"
        sudo systemctl start mongod
        sudo systemctl enable mongod
        echo -e "${GREEN}✓ MongoDB service started${NC}"
    else
        echo -e "${GREEN}✓ MongoDB is already installed and running${NC}"
    fi
fi

# Get server IP to display in the console
IP_ADDRESS=$(hostname -I | awk '{print $1}')
PORT=${PORT:-3000}

if [ -z "$IP_ADDRESS" ]; then
  echo -e "${RED}Error: Could not determine local IP address.${NC}"
  exit 1
fi

# Check if .env.local exists
if [ ! -f .env.local ]; then
  echo -e "${YELLOW}No .env.local file found. Creating minimal configuration...${NC}"
  
  # Create a basic .env.local file with essential configurations
  cat > .env.local << EOF
# NextAuth Configuration
NEXTAUTH_URL=http://$IP_ADDRESS:$PORT
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# MongoDB Connection
MONGODB_URI=mongodb://localhost:27017/certcop

# General App Settings
NODE_ENV=production
NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:$PORT
PORT=$PORT
EOF
  echo -e "${GREEN}Created .env.local with network configuration.${NC}"
else
  # Update existing .env.local with network settings
  echo -e "${YELLOW}Updating .env.local with network settings...${NC}"
  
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
  
  # Update NODE_ENV if needed
  if grep -q "NODE_ENV" .env.local; then
    sed -i "s|NODE_ENV=.*|NODE_ENV=production|" .env.local
  else
    echo "NODE_ENV=production" >> .env.local
  fi
  
  # Update PORT if needed
  if grep -q "PORT=" .env.local; then
    sed -i "s|PORT=.*|PORT=$PORT|" .env.local
  else
    echo "PORT=$PORT" >> .env.local
  fi
fi

# Check for node_modules
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}Node modules not found. Installing dependencies...${NC}"
  
  # Check for essential npm packages first
  echo -e "${YELLOW}Installing essential packages first...${NC}"
  npm install dotenv mongoose bcryptjs next-auth
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to install essential dependencies. Please check your npm configuration.${NC}"
    exit 1
  fi
  
  # Then install all remaining dependencies
  echo -e "${YELLOW}Installing all remaining dependencies...${NC}"
  npm install
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to install all dependencies. Please run 'npm install' manually.${NC}"
    exit 1
  else
    echo -e "${GREEN}✓ Dependencies installed successfully${NC}"
  fi
fi

# Ensure we have appropriate middleware and error handling for API responses
echo -e "${YELLOW}Checking for important error handling components...${NC}"

# Check for proper error handling in key components
COMPONENTS_CHECKED=0
COMPONENTS_VERIFIED=0

if grep -q "Content-Type.*application/json" app/api/statistics/superadmin/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
else
  echo -e "${YELLOW}Warning: Content-Type headers might be missing in superadmin API routes${NC}"
fi

if grep -q "Content-Type.*application/json" app/api/statistics/visitors/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
else
  echo -e "${YELLOW}Warning: Content-Type headers might be missing in visitors API routes${NC}"
fi

if grep -q "Content-Type.*application/json" app/api/users/online/route.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
else
  echo -e "${YELLOW}Warning: Content-Type headers might be missing in users API routes${NC}"
fi

if grep -q "application/javascript.*charset=utf-8" middleware.ts 2>/dev/null; then
  COMPONENTS_VERIFIED=$((COMPONENTS_VERIFIED+1))
  COMPONENTS_CHECKED=$((COMPONENTS_CHECKED+1))
else
  echo -e "${YELLOW}Warning: Proper JavaScript MIME types might be missing in middleware.ts${NC}"
fi

if [ $COMPONENTS_CHECKED -gt 0 ] && [ $COMPONENTS_VERIFIED -eq $COMPONENTS_CHECKED ]; then
  echo -e "${GREEN}✓ API error handling enhancements are in place.${NC}"
else
  echo -e "${YELLOW}Warning: Some API components may be missing proper error handling.${NC}"
  echo -e "${YELLOW}This may lead to 'Unexpected token <' errors in the browser console.${NC}"
  echo -e "${YELLOW}Consider running the error handling enhancement script if available.${NC}"
fi

# Always build the application to ensure we have the latest version
echo -e "${YELLOW}Building application...${NC}"
NODE_OPTIONS=--max_old_space_size=4096 npm run build

if [ $? -ne 0 ]; then
  echo -e "${RED}Failed to build application. Please check the errors above.${NC}"
  exit 1
else
  echo -e "${GREEN}✓ Application built successfully${NC}"
fi

# Check Next.js version
NEXT_VERSION=$(grep '"next":' package.json | cut -d'"' -f4)
echo -e "${YELLOW}Using Next.js version: ${NEXT_VERSION}${NC}"

# Create necessary directories if they don't exist
echo -e "${YELLOW}Ensuring required directories exist...${NC}"
mkdir -p public/images public/uploads data logs
chmod -R 755 public data logs

# Check for service worker files
echo -e "${YELLOW}Verifying service worker files...${NC}"
if [ ! -f "public/service-worker.js" ] || [ ! -f "public/register-sw.js" ] || [ ! -f "public/clear-image-cache.js" ]; then
  echo -e "${RED}Warning: One or more service worker files are missing!${NC}"
  echo -e "${YELLOW}These files are required for the image caching solution.${NC}"
  echo -e "${YELLOW}Make sure you transferred all files from the repository.${NC}"
fi

# Check for admin user and create if needed
echo -e "${YELLOW}Checking for admin users...${NC}"

# Default admin credentials (can be overridden with environment variables)
ADMIN_EMAIL=${ADMIN_EMAIL:-"admin@certcop.com"}
ADMIN_PASSWORD=${ADMIN_PASSWORD:-"Admin@1234"}
ADMIN_FIRST_NAME=${ADMIN_FIRST_NAME:-"System"}
ADMIN_LAST_NAME=${ADMIN_LAST_NAME:-"Administrator"}
ADMIN_USERNAME=${ADMIN_USERNAME:-"admin"}

# Create a more comprehensive admin user setup script
cat > create-admin-temp.js << EOF
// Temporary script to create an admin user if none exists
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

async function main() {
  try {
    // MongoDB connection
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/certcop';
    console.log(\`Connecting to MongoDB at \${MONGODB_URI}\`);
    
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000 // 10 seconds timeout for MongoDB connection
    });
    
    console.log('Connected to MongoDB successfully');
    
    // Define User schema (simplified)
    const UserSchema = new mongoose.Schema({
      email: { type: String, required: true, unique: true, lowercase: true },
      username: { type: String, required: false, unique: true, sparse: true },
      password: { type: String, required: true },
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      role: { type: String, enum: ['user', 'admin', 'superadmin'], default: 'user' },
      isActive: { type: Boolean, default: true },
      isEmailVerified: { type: Boolean, default: true },
      isAdminCreated: { type: Boolean, default: true },
      plan: { type: String, enum: ['free', 'basic', 'pro', 'enterprise'], default: 'free' },
      mfa: { 
        enabled: { type: Boolean, default: false },
        secret: { type: String, default: '' }
      },
      paymentMethods: [{ type: Object }],
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date, default: Date.now },
      lastLoginAt: { type: Date },
      organization: { type: String, default: 'CertCop' }
    });
    
    // Use or create the User model
    const User = mongoose.models.User || mongoose.model('User', UserSchema);
    
    // Check if any admin exists
    const adminCount = await User.countDocuments({ role: { \$in: ['admin', 'superadmin'] } });
    
    if (adminCount > 0) {
      console.log('At least one admin user already exists in the database.');
      
      // Look for system superadmin to ensure it exists
      const superAdmin = await User.findOne({ role: 'superadmin' });
      if (superAdmin) {
        console.log(\`A superadmin user exists with email: \${superAdmin.email}\`);
      } else {
        console.log('No superadmin found, but regular admin exists.');
      }
      
      // Check if the specified admin email exists
      const specifiedAdmin = await User.findOne({ email: '${ADMIN_EMAIL}' });
      if (specifiedAdmin) {
        console.log(\`The specified admin email ${ADMIN_EMAIL} exists in the database.\`);
        
        // Ensure this user is a superadmin
        if (specifiedAdmin.role !== 'superadmin') {
          specifiedAdmin.role = 'superadmin';
          specifiedAdmin.plan = 'enterprise';
          await specifiedAdmin.save();
          console.log(\`User \${specifiedAdmin.email} has been promoted to superadmin.\`);
        }
      } else if (adminCount < 2) {
        // If there's only one admin and it's not the one we want, create our specified admin too
        console.log(\`Creating additional superadmin with email ${ADMIN_EMAIL}\`);
        await createNewAdmin();
      }
      
      return;
    } else {
      console.log('No admin users found in the database. Creating superadmin...');
      await createNewAdmin();
    }
    
    async function createNewAdmin() {
      // Check if the email is already in use
      const existingUser = await User.findOne({ email: '${ADMIN_EMAIL}' });
      if (existingUser) {
        if (existingUser.role !== 'admin' && existingUser.role !== 'superadmin') {
          existingUser.role = 'superadmin';
          existingUser.plan = 'enterprise';
          existingUser.isActive = true;
          
          // Ensure username is set
          if (!existingUser.username) {
            existingUser.username = '${ADMIN_USERNAME}';
          }
          
          await existingUser.save();
          console.log(\`Existing user \${existingUser.email} promoted to superadmin\`);
        }
        return;
      }
      
      // Create new admin with full user profile
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('${ADMIN_PASSWORD}', salt);
      
      const adminUser = new User({
        email: '${ADMIN_EMAIL}',
        username: '${ADMIN_USERNAME}',
        password: hashedPassword,
        firstName: '${ADMIN_FIRST_NAME}',
        lastName: '${ADMIN_LAST_NAME}',
        role: 'superadmin',
        isActive: true,
        isEmailVerified: true,
        isAdminCreated: true,
        plan: 'enterprise',
        organization: 'CertCop',
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      try {
        await adminUser.save();
        console.log(\`✓ Superadmin user created successfully with email: \${adminUser.email}\`);
      } catch (error) {
        console.error('Error saving admin user:', error.message);
        // Try with a different username if username collision
        if (error.code === 11000 && error.keyPattern && error.keyPattern.username) {
          console.log('Username collision detected. Trying with a different username...');
          adminUser.username = '${ADMIN_USERNAME}_' + Math.floor(Math.random() * 1000);
          await adminUser.save();
          console.log(\`✓ Superadmin user created with alternate username: \${adminUser.username}\`);
        } else {
          throw error;
        }
      }
    }
    
  } catch (error) {
    console.error('Error in admin setup:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
  
  process.exit(0);
}

main();
EOF

# Install necessary packages for admin creation
echo -e "${YELLOW}Installing required packages for admin user creation...${NC}"
npm install bcryptjs mongoose dotenv
PACKAGE_RESULT=$?

if [ $PACKAGE_RESULT -ne 0 ]; then
  echo -e "${RED}Failed to install required packages for admin creation.${NC}"
  echo -e "${YELLOW}Will try to continue anyway, but admin user creation might fail.${NC}"
fi

# Wait for MongoDB to be fully available
echo -e "${YELLOW}Waiting for MongoDB to be fully available...${NC}"
sleep 3

# Run the script
echo -e "${YELLOW}Creating admin user...${NC}"
node create-admin-temp.js
ADMIN_RESULT=$?

# Remove the temporary script
rm create-admin-temp.js

if [ $ADMIN_RESULT -eq 0 ]; then
  echo -e "${GREEN}✓ Admin user setup completed${NC}"
  echo -e "${GREEN}------------------------------------------------${NC}"
  echo -e "${YELLOW}Default admin credentials:${NC}"
  echo -e "  Email:    ${ADMIN_EMAIL}"
  echo -e "  Username: ${ADMIN_USERNAME}"
  echo -e "  Password: ${ADMIN_PASSWORD}"
  echo -e "${RED}IMPORTANT: Change this password after first login!${NC}"
  echo -e "${GREEN}------------------------------------------------${NC}"
else
  echo -e "${RED}Failed to set up admin user. You may need to create one manually.${NC}"
  echo -e "${YELLOW}Common causes:${NC}"
  echo -e "  - MongoDB connection issues"
  echo -e "  - Missing Node.js packages"
  echo -e "  - Schema conflicts"
  echo -e "${YELLOW}Try running the app and using the add-superadmin.js script separately.${NC}"
fi

# Set environment variables
export NEXT_PUBLIC_SITE_URL="http://$IP_ADDRESS:$PORT"
export NEXTAUTH_URL="http://$IP_ADDRESS:$PORT" 
export PORT=$PORT

# Display connection information
echo
echo -e "${GREEN}===== CertCop is Starting =====${NC}"
echo -e "Access CertCop at: ${YELLOW}http://$IP_ADDRESS:$PORT${NC}"
echo -e "Make sure your firewall allows connections to port $PORT."
echo -e "${GREEN}================================${NC}"
echo
echo -e "${GREEN}Default Login Credentials:${NC}"
echo -e "  Email:    ${YELLOW}${ADMIN_EMAIL}${NC}"
echo -e "  Username: ${YELLOW}${ADMIN_USERNAME}${NC}"
echo -e "  Password: ${YELLOW}${ADMIN_PASSWORD}${NC}"
echo -e "${RED}IMPORTANT: Change this password after first login!${NC}"
echo -e "${GREEN}================================${NC}"

# Configure firewall if needed
if command_exists ufw; then
  echo -e "${YELLOW}Checking firewall status...${NC}"
  UFW_STATUS=$(sudo ufw status | grep -o "Status: active")
  
  if [ -n "$UFW_STATUS" ]; then
    echo -e "${YELLOW}Firewall is active. Ensuring port $PORT is open...${NC}"
    sudo ufw allow $PORT/tcp
    echo -e "${GREEN}✓ Firewall configured to allow port $PORT${NC}"
  else
    echo -e "${GREEN}✓ Firewall is not active. No firewall configuration needed.${NC}"
  fi
fi

# Create systemd service file for CertCop
echo -e "${YELLOW}Setting up CertCop as a systemd service...${NC}"

# Create systemd service file
cat > /tmp/certcop.service << EOF
[Unit]
Description=CertCop Certificate Management System
After=network.target mongodb.service
Wants=mongodb.service

[Service]
Type=simple
User=$(whoami)
WorkingDirectory=$(pwd)
Environment="PORT=${PORT:-3000}"
Environment="NODE_ENV=production"
Environment="NEXT_PUBLIC_SITE_URL=http://$IP_ADDRESS:${PORT:-3000}"
Environment="NEXTAUTH_URL=http://$IP_ADDRESS:${PORT:-3000}"
Environment="NODE_OPTIONS=--max_old_space_size=4096"
ExecStart=$(which npm) start
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Move service file to systemd directory
sudo mv /tmp/certcop.service /etc/systemd/system/certcop.service
sudo systemctl daemon-reload

# Check if we need to perform database migrations
if [ -f "db-migrations.js" ]; then
  echo -e "${YELLOW}Found database migrations file. Running migrations...${NC}"
  node db-migrations.js
  if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Database migrations completed successfully${NC}"
  else
    echo -e "${RED}⚠ Database migrations failed, but continuing with server startup${NC}"
  fi
fi

# Start and enable the service
echo -e "${YELLOW}Starting CertCop service...${NC}"
sudo systemctl enable certcop.service
sudo systemctl start certcop.service

# Check if service started successfully
sleep 3
if systemctl is-active --quiet certcop.service; then
  echo -e "${GREEN}✓ CertCop service started successfully${NC}"
  echo -e "${YELLOW}Service status:${NC}"
  systemctl status certcop.service --no-pager | head -n 15
else
  echo -e "${RED}Failed to start CertCop service. Trying again...${NC}"
  sudo systemctl restart certcop.service
  sleep 3
  
  if systemctl is-active --quiet certcop.service; then
    echo -e "${GREEN}✓ CertCop service started successfully on second attempt${NC}"
  else
    echo -e "${RED}Failed to start CertCop service. Please check the logs:${NC}"
    echo -e "${YELLOW}sudo journalctl -u certcop.service -n 50${NC}"
    echo -e "${YELLOW}Starting in development mode as fallback...${NC}"
    npm run dev -- -p ${PORT:-3000}
  fi
fi

echo -e "${GREEN}=============== IMPORTANT COMMANDS ===============${NC}"
echo -e "${YELLOW}To check service status:${NC} sudo systemctl status certcop.service"
echo -e "${YELLOW}To restart the service:${NC} sudo systemctl restart certcop.service"
echo -e "${YELLOW}To stop the service:${NC} sudo systemctl stop certcop.service"
echo -e "${YELLOW}To view logs:${NC} sudo journalctl -u certcop.service -f"
echo -e "${YELLOW}To start development server:${NC} ./dev.sh"
echo -e "${GREEN}=================================================${NC}"
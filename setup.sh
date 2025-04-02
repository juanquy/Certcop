#!/bin/bash

# CertCop Next.js Setup Script
echo "Starting CertCop Next.js setup..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 18.17.0 or higher."
    exit 1
fi

# Check Node.js version (Next.js 14+ requires Node.js 18.17.0 or later)
NODE_VERSION=$(node -v | cut -d 'v' -f 2)
NODE_MAJOR=$(echo $NODE_VERSION | cut -d '.' -f 1)
NODE_MINOR=$(echo $NODE_VERSION | cut -d '.' -f 2)
NODE_PATCH=$(echo $NODE_VERSION | cut -d '.' -f 3)

if [ $NODE_MAJOR -lt 18 ] || ([ $NODE_MAJOR -eq 18 ] && [ $NODE_MINOR -lt 17 ]); then
    echo "Node.js version $NODE_VERSION is not supported. Please upgrade to Node.js 18.17.0 or higher."
    echo "Next.js 14.2.26 requires Node.js 18.17.0 or higher for optimal performance."
    exit 1
fi

# Create necessary directories
mkdir -p public/images
mkdir -p .next
mkdir -p data
mkdir -p logs

# Set correct permissions
chmod -R 755 public
chmod -R 755 .next
chmod -R 755 data
chmod -R 755 logs

# Install dependencies
echo "Installing dependencies..."
npm install
npm install dotenv recharts --save

# Set up environment variables
if [ ! -f .env.local ]; then
    echo "Creating .env.local file..."
    cp .env.example .env.local
    echo "Please edit .env.local with your specific configuration"
fi

# Build the application
echo "Building the application..."
npm run build

# Check for admin user and create if needed
echo "Checking for admin users..."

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
    console.log('Connected to MongoDB');
    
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
  echo "Admin user check completed"
  echo "Default admin credentials:"
  echo "  Email: ${ADMIN_EMAIL}"
  echo "  Password: ${ADMIN_PASSWORD}"
  echo "IMPORTANT: Change this password after first login!"
else
  echo "Failed to set up admin user. You may need to create one manually."
fi

# Setup complete
echo "CertCop Next.js setup completed successfully!"
echo "To start the development server: npm run dev"
echo "To start the production server: npm start"
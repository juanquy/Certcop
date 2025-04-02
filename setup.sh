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

# Set up environment variables
if [ ! -f .env.local ]; then
    echo "Creating .env.local file..."
    cp .env.example .env.local
    echo "Please edit .env.local with your specific configuration"
fi

# Build the application
echo "Building the application..."
npm run build

# Create initial admin user if none exists
echo "Checking for admin users..."
node create-admin.js

# Setup complete
echo "CertCop Next.js setup completed successfully!"
echo "To start the development server: npm run dev"
echo "To start the production server: npm start"
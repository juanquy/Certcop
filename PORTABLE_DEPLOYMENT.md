# CertCop Portable Deployment Guide

This guide explains how to deploy CertCop on any system, making it fully portable.

## Quick Start

1. Run the deployment script to set up, build, and start the application:
   ```
   ./run-certcop.sh
   ```

   This single script handles configuration, network setup, and server startup.

## Manual Deployment Steps

If you prefer to deploy manually or customize the process, follow these steps:

### 1. Prerequisites

- Node.js 16.14.0 or higher
- npm or yarn
- MongoDB (accessible locally or remotely)

### 2. Initial Setup

1. Create environment configuration:
   ```
   cp .env.example .env.local
   ```

2. Edit `.env.local` with your specific settings:
   - MongoDB connection string
   - Authentication secret
   - Email configuration
   - Other application settings

3. Install dependencies:
   ```
   npm install
   ```

4. Build the application:
   ```
   npm run build
   ```

### 3. Configuring for Network Access

To make CertCop accessible on a network or server environment:

1. Simply run the CertCop script with network configuration:
   ```
   ./run-certcop.sh
   ```

   This script:
   - Detects your server's IP address
   - Updates environment variables for network access
   - Configures the server to listen on all network interfaces
   - Installs dependencies and builds the application if needed
   - Starts the server with the correct network settings

2. Alternatively, manually edit `.env.local`:
   ```
   NEXT_PUBLIC_SITE_URL=http://YOUR_IP_ADDRESS:3000
   NEXTAUTH_URL=http://YOUR_IP_ADDRESS:3000
   ```

### 4. Starting the Application

Start the application in production mode:
```
npm start
```

Or use the portable startup script:
```
./run-certcop.sh
```

### 5. Creating a Portable Archive

To create a portable archive for deployment elsewhere:

1. Create an archive excluding node_modules and build files:
   ```
   tar -czf certcop_portable.tar.gz --exclude=node_modules --exclude=.next --exclude=.git .
   ```

2. Transfer the archive to the target system

3. Extract the archive:
   ```
   tar -xzf certcop_portable.tar.gz
   ```

4. Run the deployment script on the new system:
   ```
   ./deploy.sh
   ```

## File Structure Overview

```
/
├── app/                  # Next.js 14 application code
├── components/           # React components
├── lib/                  # Utility functions
├── models/               # MongoDB models
├── public/               # Static files
├── .env.example          # Environment variables template
├── deploy.sh             # Deployment script
├── lan-setup.sh          # LAN configuration script
├── run-certcop.sh        # Portable startup script
└── setup.sh              # Initial setup script
```

## Environment Variables

Key environment variables to configure:

| Variable            | Description                           | Default               |
|---------------------|---------------------------------------|------------------------|
| MONGODB_URI         | MongoDB connection string             | mongodb://localhost/certcop |
| NEXTAUTH_SECRET     | Secret for authentication             | (Generated randomly)   |
| NEXTAUTH_URL        | URL for authentication callbacks      | http://localhost:3000  |
| PORT                | Port to run the server on             | 3000                   |
| NODE_ENV            | Environment (development/production)  | production             |

## Troubleshooting

### MongoDB Connection Issues
- Verify MongoDB is running and accessible
- Check the MONGODB_URI in .env.local
- Ensure firewall rules allow MongoDB connections

### Network Access Issues
- Verify PORT is not blocked by firewall
- Confirm the correct IP address is used in environment variables
- Test local access first (localhost:3000)

### Build Errors
- Check Node.js version (`node -v`)
- Clear the .next directory: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`

### Runtime Errors
- Check application logs in the logs/ directory
- Verify all required environment variables are set
- Restart the application after configuration changes
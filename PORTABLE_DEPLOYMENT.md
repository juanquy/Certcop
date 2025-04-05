# CertCop Portable Deployment Guide

This guide explains how to deploy CertCop on any system, making it fully portable.

## Quick Start (All-in-one Installation)

Our new all-in-one deployment script handles everything, including installing Node.js, MongoDB, and setting up the initial admin user:

1. Verify system compatibility (optional but recommended):
   ```
   chmod +x certcop-test.sh
   ./certcop-test.sh
   ```
   
   This will check if your system meets all requirements without making any changes.

2. Run the complete deployment script with root permissions:
   ```
   chmod +x certcop.sh
   sudo ./certcop.sh
   ```

   This single script:
   - Detects and installs Node.js 18.x if missing
   - Detects and installs MongoDB 4.4+ if missing
   - Creates necessary directories and sets permissions
   - Configures environment variables and firewall rules
   - Creates an initial superadmin user
   - Builds and starts the application
   
3. Access the application through your browser at:
   - http://SERVER_IP:3000 (for network/remote access)
   - http://localhost:3000 (for local access)

The default admin credentials will be displayed when the script completes.

## Manual Deployment Steps

If you prefer to deploy manually or customize the process, follow these steps:

### 1. Prerequisites

- Node.js 18.17.0 or higher (required for Next.js 14.2.26)
- npm 9.0.0 or higher
- MongoDB 4.4.0 or higher (accessible locally or remotely)

**Installing Prerequisites**:

* **Ubuntu/Debian**:
```bash
# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB 4.4+
wget -qO - https://www.mongodb.org/static/pgp/server-4.4.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

* **CentOS/RHEL**:
```bash
# Install Node.js 18.x
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Install MongoDB 4.4+
cat <<EOF | sudo tee /etc/yum.repos.d/mongodb-org-4.4.repo
[mongodb-org-4.4]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/$releasever/mongodb-org/4.4/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-4.4.asc
EOF
sudo yum install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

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
   ./certcop.sh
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
./certcop.sh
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
├── certcop.sh            # Portable startup script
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

## Verifying Deployment

To verify your CertCop installation is working properly:

1. **Run the test script**:
   ```bash
   ./certcop-test.sh
   ```
   This will check all dependencies and verify system compatibility.

2. **Check service worker files**:
   Make sure these files exist in the `public` directory:
   - `service-worker.js` 
   - `register-sw.js`
   - `clear-image-cache.js`
   
   These files are essential for the image caching solution.

3. **Visit the application dashboard** at http://SERVER_IP:3000/dashboard
   This confirms the application is running and accessible.

## Troubleshooting

### MongoDB Connection Issues
- Verify MongoDB is running: `sudo systemctl status mongod`
- Check the MONGODB_URI in .env.local
- Ensure firewall rules allow MongoDB connections
- Run `mongo` command to verify direct access to the database

### Network Access Issues
- Verify PORT is not blocked by firewall: `sudo ufw status`
- Check that the server is listening: `netstat -tuln | grep 3000`
- Confirm the correct IP address is set: `hostname -I`
- Test local access first (localhost:3000)

### Build Errors
- Check Node.js version: `node -v` (should be 18.17.0+)
- Clear the .next directory: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check disk space: `df -h` (ensure you have at least 1GB free)

### Image Loading Issues
- Check the service worker files in `/public` directory
- Clear browser cache or try in incognito mode
- See [IMAGE_FIX.md](./IMAGE_FIX.md) for detailed troubleshooting
- Test using the image test page at `/simple-image-test.html`

### Runtime Errors
- Check application logs in the logs/ directory
- Verify all required environment variables are set
- Restart the application after configuration changes
- Check memory usage: `free -m` (ensure you have at least 2GB RAM)
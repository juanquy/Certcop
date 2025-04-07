# CertCop Deployment Guide

This guide provides detailed instructions for deploying CertCop in various environments, from development to production.

## Deployment Scripts Overview

CertCop includes several deployment scripts to make installation easy on different systems:

| Script | Purpose | When to Use |
|--------|---------|-------------|
| `certcop.sh` | Comprehensive deployment for new servers | Use when setting up on a fresh system |
| `deploy.sh` | Guided deployment for prepared servers | Use when Node.js and MongoDB are already installed |
| `setup.sh` | Basic setup for development | Use for development and testing |
| `dev.sh` | Start development server with debug options | Use during development |

## System Requirements

- **Operating System:** Linux (Ubuntu/Debian/CentOS recommended)
- **Node.js:** v18.17.0 or higher (Next.js 14.2.26 requirement)
- **MongoDB:** v4.4 or higher
- **RAM:** 4GB minimum (8GB recommended)
- **Disk Space:** 2GB minimum for application

## Option 1: Full Automated Deployment

The `certcop.sh` script provides a comprehensive setup for new environments.

### What It Does

1. Installs Node.js 18.x if not already installed
2. Installs MongoDB 4.4 if not already installed
3. Sets up environment variables automatically based on server IP
4. Installs all dependencies and builds the application
5. Creates an admin user with default credentials
6. Configures CertCop as a systemd service
7. Starts the service and enables it on boot
8. Configures firewall rules (if UFW is present)

### Steps

```bash
# Clone the repository
git clone https://github.com/yourusername/certcop.git
cd certcop

# Make the script executable
chmod +x certcop.sh

# Run the script
./certcop.sh
```

After completion, the service will be running and accessible at `http://YOUR_SERVER_IP:3000`.

## Option 2: Guided Deployment

The `deploy.sh` script provides a more interactive approach for servers with existing components.

### What It Does

1. Checks for required dependencies (Node.js, npm, MongoDB)
2. Creates necessary directories and sets permissions
3. Prompts for environment configuration
4. Installs dependencies and builds the application
5. Creates an admin user
6. Creates a portable startup script (`run-certcop.sh`)
7. Offers to create a backup archive for easy transfer to other systems

### Steps

```bash
# Clone the repository
git clone https://github.com/yourusername/certcop.git
cd certcop

# Make the script executable
chmod +x deploy.sh

# Run the script
./deploy.sh
```

After completion, run the portable startup script:

```bash
./run-certcop.sh
```

## Option 3: Basic Setup for Development

The `setup.sh` script provides minimal setup for development environments.

### What It Does

1. Checks Node.js version compatibility
2. Creates necessary directories
3. Installs dependencies
4. Builds the application
5. Creates a default admin user

### Steps

```bash
# Clone the repository
git clone https://github.com/yourusername/certcop.git
cd certcop

# Make the script executable
chmod +x setup.sh

# Run the script
./setup.sh

# Start the development server
npm run dev
```

## Option 4: Manual Deployment

For full control over the deployment process:

### Steps

1. Ensure prerequisites are installed
   - Node.js 18.17.0 or higher
   - MongoDB 4.4 or higher

2. Clone the repository
   ```bash
   git clone https://github.com/yourusername/certcop.git
   cd certcop
   ```

3. Create a `.env.local` file with your configuration
   ```
   MONGODB_URI=mongodb://localhost:27017/certcop
   NEXTAUTH_URL=http://your-server-ip:3000
   NEXTAUTH_SECRET=your-secret-key
   NODE_ENV=production
   PORT=3000
   NEXT_PUBLIC_SITE_URL=http://your-server-ip:3000
   ```

4. Install dependencies
   ```bash
   npm install
   ```

5. Build the application
   ```bash
   npm run build
   ```

6. Start the production server
   ```bash
   npm start
   ```

7. Create an admin user manually
   ```bash
   node add-superadmin.js
   ```

## Accessing the Application

After deployment, CertCop is accessible at:
- `http://YOUR_SERVER_IP:3000`

Default admin credentials:
- Email: admin@certcop.com
- Password: Admin@1234

**IMPORTANT:** Change the default password immediately after first login.

## Service Management

If you used the `certcop.sh` script, CertCop runs as a systemd service:

```bash
# Check service status
sudo systemctl status certcop.service

# Restart the service
sudo systemctl restart certcop.service

# Stop the service
sudo systemctl stop certcop.service

# View logs
sudo journalctl -u certcop.service -f
```

## Troubleshooting

### MongoDB Connection Issues

If you encounter MongoDB connection problems:

1. Check if MongoDB is running:
   ```bash
   sudo systemctl status mongod
   ```

2. If not running, start it:
   ```bash
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

3. Verify MongoDB connection string in `.env.local` file

### Node.js Version Issues

If you encounter Node.js compatibility issues:

1. Check your Node.js version:
   ```bash
   node -v
   ```

2. If less than v18.17.0, upgrade Node.js:
   ```bash
   # Using NVM (recommended)
   nvm install 18.17.0
   nvm use 18.17.0
   
   # Or system-wide on Ubuntu/Debian
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

### Service Not Starting

If the systemd service fails to start:

1. Check the service logs:
   ```bash
   sudo journalctl -u certcop.service -n 50
   ```

2. Verify the `.env.local` file exists and contains correct values

3. Check file permissions:
   ```bash
   chmod -R 755 public data logs .next
   ```

## Upgrading

To upgrade CertCop to a newer version:

1. Stop the service
   ```bash
   sudo systemctl stop certcop.service
   ```

2. Pull the latest changes
   ```bash
   git pull
   ```

3. Install any new dependencies
   ```bash
   npm install
   ```

4. Rebuild the application
   ```bash
   npm run build
   ```

5. Restart the service
   ```bash
   sudo systemctl start certcop.service
   ```

## Backup and Restore

### Creating a Backup

The `deploy.sh` script offers an option to create a portable backup archive.

To manually create a backup:

```bash
# Create a database backup
mongodump --db certcop --out ./backups/mongo_backup_$(date +"%Y%m%d")

# Create application backup excluding large directories
tar -czf certcop_backup_$(date +"%Y%m%d").tar.gz --exclude=node_modules --exclude=.next --exclude=.git .
```

### Restoring from Backup

To restore from a backup:

1. Extract the application backup
   ```bash
   tar -xzf certcop_backup_YYYYMMDD.tar.gz
   ```

2. Restore the database (if you have a database backup)
   ```bash
   mongorestore --db certcop ./backups/mongo_backup_YYYYMMDD/certcop
   ```

3. Install dependencies and rebuild
   ```bash
   npm install
   npm run build
   ```

4. Start the application
   ```bash
   npm start
   ```

## Security Considerations

1. **Change Default Admin Password**: Immediately change the default admin password after first login
2. **Use HTTPS**: For production environments, configure HTTPS using a reverse proxy like Nginx or Apache
3. **Firewall Configuration**: Restrict access to your MongoDB port and other sensitive ports
4. **Regular Backups**: Implement regular database and application backups
5. **Keep Updated**: Regularly update Node.js, MongoDB, and application dependencies
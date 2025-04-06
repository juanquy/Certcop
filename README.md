# CertCop

CertCop is a comprehensive certificate management and monitoring solution designed for system administrators. It helps discover, track, and manage SSL/TLS certificates across your infrastructure to prevent unexpected expirations and service outages.

## Features

- **Certificate Discovery**: Automatically scan servers to find and catalog all SSL/TLS certificates
- **Expiration Monitoring**: Get notified before certificates expire to prevent service outages
- **Lifecycle Management**: Manage the entire certificate lifecycle from issuance to renewal
- **Customizable Dashboard**: Visualize certificate health and status
- **Multi-server Support**: Monitor certificates across multiple environments
- **User Management**: Role-based access control for team collaboration
- **Agent-Based Scanning**: Deploy agents on servers to automatically discover certificates
- **Windows Agent UI**: Graphical interface for Windows agent configuration and deployment
- **Subscription Plans**: Multiple tiers with different resource limits and features
- **Light/Dark Mode**: Customizable user interface theme
- **Visitor Analytics**: Track site traffic and user engagement in real-time (SuperAdmin)

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- MongoDB 5.x or higher

### Complete Installation (NEW! All-in-one setup)

Our new deployment script handles everything automatically:

1. Clone the repository:
   ```bash
   git clone https://github.com/juanquy/CertCop.git
   cd CertCop
   ```

2. Run the complete deployment script with root permissions:
   ```bash
   chmod +x certcop.sh
   sudo ./certcop.sh
   ```

This single script:
- Detects and installs Node.js 18.x if missing
- Detects and installs MongoDB 4.4+ if missing
- Creates necessary directories and sets permissions
- Configures environment variables
- Sets up firewall rules (if ufw is present)
- Creates an initial superadmin user
- Sets up a systemd service for automatic startup
- Builds and starts the application as a background service

3. Access the application at http://localhost:3000 (or http://SERVER_IP:3000 for network access)

### Manual Installation (Alternative method)

If you prefer to install components separately:

#### Step 1: Install Prerequisites

On Ubuntu/Debian:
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

On CentOS/RHEL:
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

#### Step 2: Verify System Compatibility

Run the test script to check if all dependencies are correctly installed:

```bash
chmod +x certcop-test.sh
./certcop-test.sh
```

This will verify Node.js version, MongoDB connection, and required files without making any changes.

#### Step 3: Deploy CertCop

1. Clone or transfer all CertCop files to your server

2. Make the deployment script executable:
   ```bash 
   chmod +x certcop.sh
   ```

3. Run the deployment script:
   ```bash
   ./certcop.sh
   ```

4. Access the application at the URL displayed in the console (typically http://SERVER_IP:3000)

### Default Admin Credentials

On first deployment, the system automatically creates an admin user with these credentials:

- Email: admin@certcop.com  
- Password: Admin@1234

**IMPORTANT: Change this password after first login for security purposes!**

You can customize the default admin credentials by setting these environment variables before running setup:
- ADMIN_EMAIL
- ADMIN_PASSWORD
- ADMIN_FIRST_NAME
- ADMIN_LAST_NAME

### Server Management

After installation with `certcop.sh`, you can manage the server using standard systemd commands:

```bash
# Check server status
sudo systemctl status certcop

# Start the server
sudo systemctl start certcop

# Stop the server
sudo systemctl stop certcop

# Restart the server
sudo systemctl restart certcop

# View server logs
sudo journalctl -u certcop -f
```

### Development Mode

If you want to run the server in development mode (for coding and debugging):

```bash
# Start the development server
./dev.sh

# Or with a custom port
PORT=4000 ./dev.sh
```

The development server provides:
- Hot reloading (changes apply instantly)
- Better error messages with source mapping
- Development tools integration

### Agent Setup

CertCop agents can be deployed on remote servers to discover and monitor certificates using our new streamlined installers:

1. **Download the installer** from the "Agent Releases" page:
   - Windows: `certcop-agent-setup.exe` (installs Windows agent with graphical UI)
   - Linux (DEB): `certcop-agent_1.1.0_amd64.deb` (for Debian/Ubuntu)
   - Linux (RPM): `certcop-agent-1.1.0-1.x86_64.rpm` (for RHEL/CentOS/Fedora)
   - Linux (universal): `certcop-agent-linux-installer.sh` (works on most distributions)

2. **Get your API key** from the "Agents > Downloads" page in the CertCop dashboard.

3. **Install the agent**:

   ```bash
   # Windows
   # Just run the installer and follow the wizard - it handles everything!
   # - Server auto-detection
   # - API key configuration via GUI
   # - Service installation
   
   # Linux with installer script
   chmod +x certcop-agent-linux-installer.sh
   sudo ./certcop-agent-linux-installer.sh --api-key YOUR_API_KEY --auto-start
   
   # Debian/Ubuntu
   sudo apt install ./certcop-agent_1.1.0_amd64.deb
   sudo nano /etc/certcop/agent-config.json  # Update API key
   sudo systemctl start certcop-agent
   
   # RHEL/CentOS/Fedora
   sudo rpm -i certcop-agent-1.1.0-1.x86_64.rpm
   sudo nano /etc/certcop/agent-config.json  # Update API key
   sudo systemctl start certcop-agent
   ```

4. **Server Auto-Discovery**: All agents now automatically detect your CertCop server on both cloud and local networks.

5. Once installed, agents will automatically scan for certificates and report back to the CertCop dashboard.

For detailed agent installation instructions, see [Agent Installers Guide](./docs/AGENT_INSTALLERS.md).

## Subscription Plans

CertCop offers multiple subscription tiers to meet different needs:

### Free Plan
- **Certificate Limit:** 3 certificates
- **Features:** Basic monitoring, email alerts, community support

### Basic Plan ($9.99/month)
- **Certificate Limit:** 10 certificates
- **Features:** Enhanced monitoring, email alerts, certificate renewal reminders, standard support, 7-day history

### Pro Plan ($19.99/month)
- **Certificate Limit:** 50 certificates
- **Features:** Advanced monitoring, email and SMS alerts, certificate renewal assistance, priority support, 30-day certificate logs and history, basic reporting

### Enterprise Plan ($49.99/month)
- **Certificate Limit:** Unlimited certificates
- **Features:** Premium monitoring, multi-channel alerts, automated certificate renewal, dedicated support, API access, custom integrations, SLA guarantees, advanced analytics

For complete details, see [User Roles and Plans Documentation](./docs/USER_ROLES_AND_PLANS.md).

## User Roles and Permissions

CertCop has a role-based permission system with three user roles:

1. **Regular User**:
   - Resource limits based on subscription plan
   - Can view and manage own certificates
   - Can add and configure agents
   - Can access personal account settings
   - Cannot access system settings or other users' data

2. **Administrator**:
   - Has Enterprise plan privileges (unlimited certificates)
   - Has all Regular User permissions
   - Can manage all users (except superadmins)
   - Can access system settings (except payment settings)
   - Can view all certificates and agents in the system

3. **Global Administrator (Superadmin)**:
   - Has Enterprise plan privileges (unlimited certificates)
   - Has complete access to all system functions
   - Can manage all users including other admins
   - Can configure system and payment settings
   - Has unrestricted access to all data
   - Can access real-time visitor analytics dashboard

## Certificate Sources

Certificates in CertCop can come from different sources, which are clearly indicated in the interface:

1. **Manually Added**: Certificates that were manually uploaded or entered by users
2. **Agent Discovered**: Certificates that were automatically discovered by deployed agents
3. **Scan Discovered**: Certificates that were found through the web-based scanner tool

## Navigation Structure

The CertCop interface features an intuitive navigation system:

1. **Top Navigation Bar**:
   - Logo and brand name
   - Theme toggle (light/dark mode)
   - Upgrade plan button (for non-Enterprise users)
   - User dropdown menu (with Account Settings and Sign Out options)

2. **Sidebar Navigation**:
   - Dashboard: Overview of certificate status and counts
   - Certificates: Complete certificate management
   - Agents: Agent management and monitoring
   - Agent Releases: Download agent binaries
   - Settings: Role-based access to configuration

For complete details, see [Navigation Documentation](./docs/NAVIGATION.md).

## Documentation

- [Certificate Management Guide](./docs/CERTIFICATES.md)
- [Navigation Structure](./docs/NAVIGATION.md)
- [User Roles and Plans](./docs/USER_ROLES_AND_PLANS.md)
- [API Key Management](./docs/API_KEYS.md)
- [Network Scanning](./docs/NETWORK_SCANNING.md)
- [Windows Agent Configuration](./docs/WINDOWS_AGENT.md)
- [Agent Installers Guide](./docs/AGENT_INSTALLERS.md)
- [Migration Guide](./MIGRATION.md)
- [Portable Deployment](./PORTABLE_DEPLOYMENT.md)
- [Update History](./UPDATES.md)

SuperAdmins can access the visitor analytics dashboard at `/superadmin/dashboard` to track real-time site traffic.

## Troubleshooting

### Image Display Issues

If you experience issues with images not displaying on the landing page:

1. Check the browser console for any errors related to image loading
2. Verify that the image paths in the database are correct
3. Make sure the `/public/uploads` directory has proper permissions
4. Clear browser cache or add cache-busting parameters to image URLs
5. Try our image testing tool at `/simple-image-test.html` to diagnose the issue
6. Use our static landing page as a fallback by accessing the site with `/?try_static=true` parameter

Once you've accessed the site with the `?try_static=true` parameter, it will continue serving the optimized static landing page for 24 hours or until you clear cookies.

Refer to [IMAGE_FIX.md](./IMAGE_FIX.md) for more detailed troubleshooting steps.

### Plan Limit Issues

If you encounter "Certificate limit reached" errors:

1. Verify your current plan and certificate usage in Account Settings
2. Remove unused certificates or upgrade to a higher plan
3. Contact an administrator if you believe there's an error

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

Copyright (c) 2025 CertCop - All Rights Reserved
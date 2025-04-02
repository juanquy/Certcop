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
- **Subscription Plans**: Multiple tiers with different resource limits and features
- **Light/Dark Mode**: Customizable user interface theme
- **Visitor Analytics**: Track site traffic and user engagement in real-time (SuperAdmin)

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- MongoDB 5.x or higher

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/juanquy/CertCop.git
   cd CertCop
   ```

2. Run the setup script:
   ```bash
   ./setup.sh
   ```
   This will:
   - Install all dependencies
   - Build the application
   - Create necessary directories
   - Set up environment variables
   - Create an initial admin user if none exists

3. Start the application:
   ```bash
   ./start.sh
   ```
   or
   ```bash
   ./run-certcop.sh
   ```

4. Access the application at http://localhost:3000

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

### Production Deployment

For production deployment, use the start script:

```bash
npm run build
npm start
```

Or run with the provided deployment scripts:

```bash
./setup.sh   # First-time setup
./start.sh   # Start the application
```

### Agent Setup

CertCop agents can be deployed on remote servers to discover and monitor certificates:

1. Download the appropriate agent binary from the "Agent Releases" page:
   - Linux (64-bit): `certcop-agent-linux-amd64`
   - Windows (64-bit): `certcop-agent-windows-amd64.exe`

2. Get your API key from the "Agents > Downloads" page in the CertCop dashboard.

3. Install the agent:
   ```bash
   # Linux
   chmod +x certcop-agent-linux-amd64
   sudo ./certcop-agent-linux-amd64 --configure --api-key YOUR_API_KEY --server-url http://your-server-ip:3000
   sudo ./certcop-agent-linux-amd64 --install-service
   sudo systemctl start certcop-agent
   
   # Windows (run as Administrator)
   certcop-agent-windows-amd64.exe --configure --api-key YOUR_API_KEY --server-url http://your-server-ip:3000
   certcop-agent-windows-amd64.exe --install-service
   sc start CertCopAgent
   ```

4. Once installed, agents will automatically scan for certificates and report back to the CertCop dashboard.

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
- [Migration Guide](./MIGRATION.md)
- [Portable Deployment](./PORTABLE_DEPLOYMENT.md)
- [Update History](./UPDATES.md)

SuperAdmins can access the visitor analytics dashboard at `/superadmin/dashboard` to track real-time site traffic.

## Troubleshooting

### Image Display Issues

If you experience issues with uploaded images not displaying on the landing page:

1. Check the browser console for any errors related to image loading
2. Verify that the image paths in the database are correct
3. Make sure the `/public/uploads` directory has proper permissions
4. Clear browser cache or add cache-busting parameters to image URLs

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
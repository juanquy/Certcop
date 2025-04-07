# CertCop: SSL/TLS Certificate Management System

CertCop is a comprehensive certificate management platform that helps organizations monitor, track, and automatically renew their SSL/TLS certificates.

## Core Features

- **Certificate Inventory**: Track all your certificates in one place
- **Expiration Monitoring**: Never miss a certificate expiration
- **Automated Renewals**: Let's Encrypt integration for automatic certificate renewal (Enterprise)
- **Network Scanning**: Discover certificates across your network infrastructure
- **Multi-channel Notifications**: Email alerts for certificate events
- **API Integration**: Connect with popular certificate authorities

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB 6.0+
- SMTP server for notifications

### Installation

1. Clone the repository
   ```bash
   git clone https://github.com/yourusername/certcop.git
   cd certcop
   ```

2. Install dependencies
   ```bash
   npm install
   ```

3. Create a `.env` file with the following variables:
   ```
   MONGODB_URI=mongodb://localhost:27017/certcop
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-here
   
   # SMTP Configuration
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=notifications@example.com
   SMTP_PASS=your-password
   SMTP_SECURE=false
   
   # Optional Let's Encrypt configuration
   LETSENCRYPT_EMAIL=admin@example.com
   ```

4. Start the development server
   ```bash
   npm run dev
   ```

5. Access the application at `http://localhost:3000`

### Production Deployment

CertCop provides several deployment scripts to make installation easy on different environments.

#### Option 1: Comprehensive Deployment (Recommended for Fresh Servers)

Use the `certcop.sh` script for a full automated deployment that handles everything:

```bash
# Clone the repository
git clone https://github.com/yourusername/certcop.git
cd certcop

# Make the script executable
chmod +x certcop.sh

# Run the comprehensive deployment script
./certcop.sh
```

This script will:
- Install Node.js and MongoDB if needed
- Set up environment variables automatically
- Install all dependencies
- Build the application
- Create an admin user
- Set up CertCop as a systemd service
- Configure firewall rules
- Start the service automatically

#### Option 2: Server with Node.js and MongoDB Already Installed

Use the `deploy.sh` script if you already have Node.js and MongoDB installed:

```bash
# Clone the repository
git clone https://github.com/yourusername/certcop.git
cd certcop

# Make the script executable
chmod +x deploy.sh

# Run the deployment script
./deploy.sh
```

This script will:
- Check for dependencies
- Guide you through setup
- Install dependencies and build the application
- Create a portable startup script (`run-certcop.sh`)

#### Option 3: Manual Deployment

For a manual deployment approach:

1. Clone the repository and install dependencies
   ```bash
   git clone https://github.com/yourusername/certcop.git
   cd certcop
   npm install
   ```

2. Create a `.env.local` file with your configuration
   ```
   MONGODB_URI=mongodb://localhost:27017/certcop
   NEXTAUTH_URL=http://your-server-ip:3000
   NEXTAUTH_SECRET=your-secret-here
   NODE_ENV=production
   PORT=3000
   NEXT_PUBLIC_SITE_URL=http://your-server-ip:3000
   ```

3. Build the application
   ```bash
   npm run build
   ```

4. Start the production server
   ```bash
   npm start
   ```

### Default Admin Login

After deployment, you can access CertCop at:
- `http://YOUR_SERVER_IP:3000`

The default admin credentials are:
- Email: admin@certcop.com
- Password: Admin@1234

**IMPORTANT:** Change the default password after first login for security reasons.

### Managing the Service

If you used the automated deployment, CertCop runs as a systemd service:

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

## Core System Components

CertCop consists of several key components:

### 1. Certificate Monitoring Service

Continuously monitors certificates for expiration and sends alerts when certificates are approaching expiry. The monitoring service:

- Tracks all certificates in the system
- Updates certificate status based on expiry date
- Triggers notifications for status changes
- Performs daily scans of all certificates

### 2. Notification System

Handles all notification types across the platform:

- Email notifications for certificate events
- Custom notification templates for different events
- Configurable notification thresholds and recipients
- Admin alerts for system events

### 3. Automated Renewal System

Enterprise-grade feature for automatic certificate renewal:

- Let's Encrypt integration for free certificate renewal
- Support for commercial CAs (DigiCert, Sectigo, GlobalSign)
- Background job processing for renewals
- Renewal queue management and status tracking

### 4. Network Scanner

Discovers SSL/TLS certificates across network infrastructure:

- IP range scanning (CIDR notation)
- Domain-based certificate discovery
- Multiple port scanning (443, 8443, etc.)
- Certificate metadata extraction

## API Documentation

CertCop provides a comprehensive API for integrating with your existing systems:

- `GET /api/certificates`: List all certificates
- `POST /api/certificates`: Add a new certificate
- `GET /api/certificates/[id]`: Get certificate details
- `PUT /api/certificates/[id]`: Update certificate
- `DELETE /api/certificates/[id]`: Delete certificate
- `POST /api/certificates/scan`: Run certificate scanner
- `GET /api/certificates/status`: Get certificate status
- `POST /api/certificates/renew`: Queue certificate for renewal

## Architecture

CertCop is built on the following technology stack:

- **Frontend**: Next.js, React, TailwindCSS
- **Backend**: Node.js, Next.js API Routes
- **Database**: MongoDB
- **Authentication**: NextAuth.js
- **Background Services**: Custom Node.js services

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request
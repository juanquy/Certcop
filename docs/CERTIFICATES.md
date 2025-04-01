# Certificate Management in CertCop

This guide provides detailed information on how to use the certificate management features in CertCop, including important information about plan-based limitations.

## Certificate Limits by Plan

CertCop enforces strict certificate limits based on the user's subscription plan:

- **Free Plan:** 3 certificates maximum
- **Basic Plan:** 10 certificates maximum
- **Pro Plan:** 50 certificates maximum
- **Enterprise Plan:** Unlimited certificates
- **Administrators & Global Administrators:** Unlimited certificates (regardless of plan)

When a user attempts to add a certificate beyond their plan's limit, they will receive a notification prompting them to upgrade their plan.

## Certificate Dashboard

The dashboard provides a high-level overview of your certificate inventory:

- **Analytics Cards**: Quick stats on active, expiring, and expired certificates
- **Status Chart**: Visual representation of certificate statuses
- **Type Chart**: Breakdown of certificate types
- **Expiration Timeline**: Monthly view of upcoming certificate expirations
- **Plan Usage**: Shows current usage against your plan's limits

## Certificate Listing

The certificates page provides a complete list of all your certificates with powerful organization features:

### Filtering Options

- **Status Tabs**: Quickly filter by All, Expiring Soon, Active, or Expired
- **Issuer Filter**: Filter certificates by the issuing Certificate Authority
- **Search**: Search across domains, issuers, and other certificate attributes
- **Sorting**: Sort by various fields (domain, expiry date, issuer, etc.)

### Certificate Actions

From the certificate listing, you can:

- **View Details**: Click on a certificate row to see expanded details
- **Edit Certificate**: Update certificate information
- **Renew Certificate**: Initiate the renewal process
- **Verify Certificate**: Verify the certificate against the current server state

## Adding Certificates

There are multiple ways to add certificates to your inventory:

### Manual Addition

1. Navigate to Certificates > Add Certificate
2. Fill in the required fields:
   - Domain Name (Common Name)
   - Issuer
   - Valid From/To dates
   - Serial Number
3. Optionally add more details:
   - Alternative Names
   - Fingerprint
   - Key Size
   - Signature Algorithm
   - Tags
   - Notes
4. Click "Add Certificate" to save

### Certificate Import

1. Navigate to Certificates > Import Certificates
2. Choose an import method:
   - Upload File (CSV, JSON, PEM)
   - JSON Data (paste JSON formatted certificate data)
   - Certificate Data (paste PEM format certificate content)
3. Set import options:
   - Add tags to imported certificates
   - Skip duplicates
4. Click "Import Certificates" to begin the import process

### Certificate Scanner

1. Navigate to Certificates > Run Scanner
2. Choose a scan method:
   - Domain List (enter domains to scan)
   - File Upload (CSV/TXT file with domains)
   - Agent (use a deployed agent to scan a network)
3. Configure scan options:
   - Ports to scan
   - Enable internal certificate detection (agent only)
   - Recursive subdomain discovery
   - Maximum subdomain depth
   - Tags to apply to discovered certificates
4. Click "Start Scan" to begin the scanning process

## Certificate Details

The certificate details page provides comprehensive information about a specific certificate:

### General Information
- Domain name
- Issued to
- Issued by
- Organization
- Status

### Validity Period
- Valid from date
- Valid to date
- Days remaining until expiry

### Technical Details
- Server location
- Fingerprint
- Certificate content
- Notification settings

## Certificate Status

CertCop uses the following status classifications:

- **Active**: Certificate is valid and not expiring within 30 days
- **Expiring Soon**: Certificate is still valid but will expire within 30 days
- **Expired**: Certificate has passed its expiration date
- **Revoked**: Certificate has been revoked by the issuer

## Plan-Based Features

Different subscription plans offer varying levels of certificate management capabilities:

### Monitoring Features by Plan

| Feature | Free | Basic | Pro | Enterprise/Admin |
|---------|------|-------|-----|------------------|
| Basic Status Check | ✓ | ✓ | ✓ | ✓ |
| Email Alerts | ✓ | ✓ | ✓ | ✓ |
| SMS Alerts | ✗ | ✗ | ✓ | ✓ |
| Custom Alert Thresholds | ✗ | ✓ | ✓ | ✓ |
| Certificate Chain Validation | ✗ | ✓ | ✓ | ✓ |
| Daily Check Frequency | 1x | 2x | 4x | Custom |
| Historical Status Data | 7 days | 7 days | 30 days | Unlimited |
| Automated Renewal | ✗ | ✗ | ✗ | ✓ |

### Certificate Analytics Access

- **Free & Basic Plans**: Basic status charts and expiration timeline
- **Pro Plan**: Advanced analytics including certificate type distribution and security ratings
- **Enterprise Plan & Administrators**: Full analytics suite including compliance reporting and historical trends

## Best Practices

1. **Regular Scanning**: Run certificate scans weekly to discover new certificates
2. **Set Notifications**: Configure email notifications for expiring certificates
3. **Use Tags**: Apply tags to organize certificates by environment, project, or team
4. **Add Notes**: Document important information about certificate usage
5. **Monitor Dashboard**: Regularly check the dashboard for certificate health
6. **Plan Management**: Keep track of your certificate count relative to your plan limits
7. **Upgrade Proactively**: If approaching your plan's certificate limit, consider upgrading before it becomes an issue

## Troubleshooting

### Plan Limit Reached
- If you receive a "Certificate limit reached" message, you'll need to either:
  - Remove unused certificates
  - Upgrade to a higher tier plan
  - Contact an administrator for assistance

### Scanner Issues
- Ensure proper network connectivity to domains being scanned
- Check firewall settings to allow scanning on specified ports
- Verify agent connectivity if using agent-based scanning

### Import Problems
- Verify CSV has the correct column headers
- Ensure JSON is properly formatted
- Check PEM certificates for proper BEGIN/END CERTIFICATE markers
- If import would exceed your plan's limit, you'll be notified before the import completes

### Certificate Validation Errors
- Verify the certificate chain is complete and valid
- Check for mismatch between certificate and server configuration
- Ensure intermediate certificates are properly installed
# CertCop Updates

This file tracks major updates and changes to the CertCop application.

## TODO List - Upcoming Features

### High Priority
- ✅ **Active User Monitoring**: Add functionality for Super Admin to monitor currently logged-in users on the server
  - ✅ Create a real-time dashboard to display active user sessions
  - ✅ Show user activity, login time, and last activity timestamp
  - Allow admins to forcibly terminate suspicious sessions if needed
  - Include filtering options by time period, user role, and activity type

### Research Items
- **Agent Connection Monitoring**: Research if it's possible for the agent to monitor current connections to the server and verify SSL/TLS health
  - Investigate methods for capturing and analyzing active server connections
  - Explore real-time SSL/TLS handshake monitoring and validation
  - Research security implications of monitoring encrypted connections
  - Determine feasibility of reporting SSL/TLS cipher suite usage and security level
  - Evaluate implementation options in the Go-based agent architecture

## 2025-04-02: SuperAdmin Dashboard and Visitor Analytics

### Added
- **SuperAdmin Dashboard**: Created a specialized dashboard for superadmins
  - Added online users tracking with real-time updates
  - Implemented daily PayPal income monitoring
  - Added latest registered users display with plan information
- **Visitor Analytics**: Implemented comprehensive visitor tracking system
  - Created real-time visitor count and graph for the past hour
  - Added unique visitor tracking with session management
  - Implemented minute-by-minute visitor statistics
  - Created detailed line charts for visitor activity visualization
- **Page Visit Tracking**: Added system-wide page visit tracking
  - Integrated with middleware for efficient request handling
  - Added session-based tracking for anonymous visitors
  - Created database schema for storing visit information
  - Implemented API endpoints for retrieving visitor statistics

## 2025-04-01: Certificate Scanner Enhancements and Certificate Management

### Fixed
- **Certificate Detection**: Fixed issue where certificate scanner was not properly detecting SSL/TLS certificates on domains
  - Implemented proper TLS connection handling using the Node.js TLS module
  - Enhanced hostname parsing and certificate data extraction
  - Added better error handling and timeouts to prevent hanging connections
- **Add to Inventory Functionality**: Fixed non-working "Add to Inventory" button in scanner results
  - Connected the button to the backend API to save certificates to the database
  - Added visual feedback to show when certificates have been added
  - Implemented "Add All to Inventory" button for batch operations
- **Image Loading Issues**: Fixed issues with image loading and caching in the settings page
  - Resolved problems with logo and hero image display in settings and landing page
  - Implemented aggressive cache-busting for images
  - Added better error handling for image loading failures
- **Certificate Edit Functionality**: Added missing certificate edit functionality
  - Created edit page and form for certificates
  - Connected to API for updating certificate details
  - Added form validation and error handling
  - Improved user experience with visual feedback during updates
- **Certificate Deletion**: Fixed non-working "Delete Certificate" button 
  - Implemented confirmation dialog for certificate deletion
  - Added proper error handling and loading states
  - Connected to API endpoint for certificate deletion
  - Improved UX with feedback during deletion process
- **SMTP Settings Validation**: Fixed error when clearing SMTP settings
  - Added detection for intentional clearing of SMTP configuration
  - Improved validation logic to handle empty fields properly
  - Enhanced error handling and user feedback

### Added
- **Certificate Extraction**: Added detailed certificate information extraction including expiration dates, issuers, and subjects
- **Scanner Documentation**: Added documentation about certificate scanner implementation in CERTIFICATES.md
- **Certificate Management**: Enhanced certificate management capabilities with full editing support
- **Email Configuration Options**: Added support for multiple mail sending methods
  - Implemented Sendmail integration as alternative to SMTP
  - Added Postfix support for systems using Postfix MTA
  - Created method-specific UI controls and validation
  - Enhanced the email configuration testing system
- **User Management Enhancements**: Improved user administration capabilities
  - Implemented password reset functionality for administrators
  - Added ability to enable/disable user accounts
  - Created interactive modals for user management actions
  - Enhanced security with proper permission checks

## 2025-03-30: Administrative Controls and Website Customization

### Added
- **Admin-only Website Customization**: Admins can now customize the landing page and pricing page content through the Settings section
  - Landing page customization includes hero text, button labels, colors, and transparency settings
  - Pricing page customization includes plan pricing, features, and discount options
- **User Account Settings Page**: Users can now update their profile information and change passwords
- **Public API for Website Settings**: Created a public API endpoint to serve customized website settings without authentication

### Fixed
- **Sign-out Functionality**: Fixed sign-out functionality that was redirecting to the dashboard instead of properly logging out
- **Authentication Flow**: Improved authentication flow with a custom logout API endpoint
- **Public Pages Access**: Made pricing, about, and contact pages accessible without authentication

### Changed
- **Pricing Structure**: Updated pricing plan structure to include four tiers: Free, Basic, Pro, and Enterprise
- **UI Components**: Upgraded UI components for better user experience and accessibility
- **API Architecture**: Improved API architecture for website settings with proper authentication checks

## 2025-03-15: Initial Release

### Features
- Certificate discovery and monitoring
- Expiration notifications
- User management
- Basic dashboard with statistics
- Authentication system
# CertCop Updates

This file tracks major updates and changes to the CertCop application.

## TODO List - Upcoming Features

### High Priority
- **Active User Monitoring**: Add functionality for Super Admin to monitor currently logged-in users on the server
  - Create a real-time dashboard to display active user sessions
  - Show user activity, login time, and last activity timestamp
  - Allow admins to forcibly terminate suspicious sessions if needed
  - Include filtering options by time period, user role, and activity type

### Research Items
- **Agent Connection Monitoring**: Research if it's possible for the agent to monitor current connections to the server and verify SSL/TLS health
  - Investigate methods for capturing and analyzing active server connections
  - Explore real-time SSL/TLS handshake monitoring and validation
  - Research security implications of monitoring encrypted connections
  - Determine feasibility of reporting SSL/TLS cipher suite usage and security level
  - Evaluate implementation options in the Go-based agent architecture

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
# CertCop User Roles and Plans Documentation

This document provides comprehensive information about CertCop's user roles, subscription plans, and permission structure.

## User Roles Overview

CertCop implements a role-based access control system with three primary roles:

1. **Regular User** (`user`)
   - Standard account with access to personal certificates
   - Resources limited by subscription plan
   - Can only modify their own account and certificates

2. **Administrator** (`admin`)
   - Administrative privileges for user management
   - Can view and manage all certificates
   - Modify site settings
   - Cannot change payment or pricing settings
   - Unlimited certificate resources

3. **Global Administrator** (`superadmin`)
   - Highest level of access
   - Full system control including payment and pricing settings
   - User management with ability to create/delete any user
   - Unlimited certificate resources
   - Can assign admin roles to other users

## Subscription Plans

CertCop offers four subscription tiers:

### 1. Free Plan
- **Certificate Limit:** 3 certificates
- **Features:**
  - Basic monitoring
  - Email alerts for expiration
  - Community support

### 2. Basic Plan
- **Price:** $9.99/month
- **Certificate Limit:** 10 certificates
- **Features:**
  - Enhanced monitoring
  - Email alerts for expiration
  - Certificate renewal reminders
  - Standard support
  - 7-day history

### 3. Pro Plan
- **Price:** $19.99/month
- **Certificate Limit:** 50 certificates
- **Features:**
  - Advanced monitoring
  - Email and SMS alerts
  - Certificate renewal assistance
  - Priority support
  - 30-day certificate logs and history
  - Basic reporting

### 4. Enterprise Plan
- **Price:** $49.99/month
- **Certificate Limit:** Unlimited certificates
- **Features:**
  - Premium monitoring
  - Multi-channel alerts
  - Automated certificate renewal
  - Dedicated support
  - API access
  - Custom integrations
  - SLA guarantees
  - Advanced analytics

## Permissions Matrix

| Feature/Capability               | User (Free) | User (Basic) | User (Pro) | User (Enterprise) | Administrator | Global Administrator |
|----------------------------------|-------------|--------------|------------|-------------------|---------------|----------------------|
| Certificate Limit                | 3           | 10           | 50         | Unlimited         | Unlimited     | Unlimited            |
| View Own Certificates            | ✓           | ✓            | ✓          | ✓                 | ✓             | ✓                    |
| View All Certificates            | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Manage Own Account               | ✓           | ✓            | ✓          | ✓                 | ✓             | ✓                    |
| View User List                   | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Manage Users                     | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Reset Regular User Passwords     | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Reset Admin User Passwords       | ✗           | ✗            | ✗          | ✗                 | ✗             | ✓                    |
| Enable/Disable Regular Users     | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Enable/Disable Admin Users       | ✗           | ✗            | ✗          | ✗                 | ✗             | ✓                    |
| Create Admin Users               | ✗           | ✗            | ✗          | ✗                 | ✗             | ✓                    |
| Delete User Accounts             | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Access Site Settings             | ✗           | ✗            | ✗          | ✗                 | ✓             | ✓                    |
| Modify Payment Settings          | ✗           | ✗            | ✗          | ✗                 | ✗             | ✓                    |
| Modify Pricing                   | ✗           | ✗            | ✗          | ✗                 | ✗             | ✓                    |
| Advanced Analytics               | ✗           | ✗            | ✗          | ✓                 | ✓             | ✓                    |
| API Access                       | ✗           | ✗            | ✗          | ✓                 | ✓             | ✓                    |

## Administrator Capabilities

### Global Administrator (superadmin)
Global Administrators have complete control over the system. They can:

- Manage all users, including creating and deleting user accounts
- Create and manage other administrators
- Reset passwords for any user, including administrators
- Enable or disable any user account, including administrators
- Configure payment processing settings
- Modify subscription pricing
- Access all certificates and analytics
- Configure global system settings

### Administrator (admin)
Administrators have elevated privileges but with some restrictions:

- Manage regular users (but cannot create other administrators)
- Reset passwords for regular users (not for other administrators)
- Enable or disable regular user accounts
- View and manage all certificates in the system
- Configure most system settings
- Cannot modify payment or pricing settings
- Have access to all monitoring features

## Plan-Based Resource Limitations

The system enforces plan-based resource limitations automatically:

- **Certificate Count Limit:** When a user attempts to add certificates beyond their plan limit, they will be prevented from doing so and prompted to upgrade.
- **Feature Access:** Features that are not included in a user's plan will be disabled or hidden in the UI.
- **Analytics Depth:** Historical data retention and analytical capabilities vary based on plan tier.

## Upgrading Plans

Regular users can upgrade their subscription plan at any time:

1. Through the upgrade button in the top navigation bar
2. Via the Plan Usage widget on the dashboard
3. From their account settings page
4. Through the pricing page

Administrators and Global Administrators automatically have Enterprise-level features and do not need to upgrade their plans.

## Role Assignment

- **Regular Users:** Created during signup or by administrators
- **Administrators:** Can only be created by Global Administrators
- **Global Administrators:** The first user in the system is typically a Global Administrator. Additional Global Administrators can only be assigned by existing Global Administrators.

## Account Management

### Closing Accounts
- Regular users can close their own accounts through account settings
- Administrators can disable regular user accounts
- Global Administrators can delete any user account except the last Global Administrator account

### Plan Changes
When a user upgrades or downgrades their plan:
- Upgrading: New features and limits are applied immediately
- Downgrading: Changes take effect at the end of the current billing cycle
- If downgrading would put a user above their new plan's resource limits, they'll be prompted to reduce usage before the downgrade takes effect

## User Management Interface

CertCop provides administrators with a comprehensive user management interface with the following capabilities:

### User Listing
- View all users in the system with filtering and sorting options
- See key details including user role, status, and last login time
- Access detailed user profiles with complete account information

### User Details
The user details page provides a comprehensive view of a user's account, including:
- Basic profile information (name, email, organization)
- Account status (active/inactive)
- Role assignment
- Creation date and last login time
- Email verification status
- MFA status
- Certificate usage statistics

### User Actions
From the user details page, administrators can perform several actions:

#### Enable/Disable User Accounts
- Toggle a user's active status with a single click
- When disabled, users cannot log into the system
- Disabling is reversible and preserves all user data
- Status changes take effect immediately

#### Password Reset
- Reset a user's password without knowing their current password
- A secure random password is automatically generated
- Administrators can customize the generated password if needed
- Password reset requires confirmation to prevent accidental resets
- New passwords must meet system security requirements (minimum 8 characters)

#### User Editing
- Modify user profile information
- Adjust role assignments (Global Administrators only)
- Update account settings

### Security Restrictions
The user management interface includes several security restrictions:
- Administrators cannot manage other administrators
- Only Global Administrators can manage administrator accounts
- Global Administrators cannot be disabled by regular administrators
- The last Global Administrator account cannot be deleted or disabled
- Password changes require appropriate permissions based on user roles
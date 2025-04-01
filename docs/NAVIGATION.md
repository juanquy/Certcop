# CertCop Navigation Structure

This document describes the navigation structure of the CertCop application, including how it adapts based on different user roles and subscription plans.

## Overview

CertCop has a responsive navigation system designed to provide intuitive access to different parts of the application while respecting user role permissions and plan-based feature availability.

## Top Navigation Bar

The top navigation bar is consistent across all pages and includes:

- **Logo**: Links to the dashboard for authenticated users or landing page for guests
- **Theme Toggle**: Switch between light and dark mode
- **Upgrade Plan Button**: Visible only to regular users who aren't on the Enterprise plan
- **User Menu Dropdown**: Located at the top-right corner
  - Displays current user's name
  - Contains "Account Settings" link (goes to /settings/account for all users)
  - Contains "Sign Out" option

## Sidebar Navigation

The sidebar provides the main navigation system with different menu items based on user roles:

### For All Users

- **Dashboard**: Overview of certificate status and counts
- **Certificates**: Complete certificate management
  - View all certificates
  - Add new certificates
  - Import certificates
  - Run certificate scanner
- **Agents**: Agent management and monitoring
  - View agents
  - Add new agents
  - Monitor agent status
- **Agent Releases**: Download agent binaries for Linux and Windows
- **Settings**: Role-specific settings access

### Regular User Settings Navigation

For regular users, the "Settings" menu item provides direct access to their account settings page, which includes:
- Profile management
- Password change
- Subscription plan information
- Account closure option

### Admin and Superadmin Settings Navigation

For admins and superadmins, the "Settings" section includes submenus:

- **Users**: User account management
  - View all users
  - Add new users
  - Edit user details
  - Manage user roles (superadmin only)
  - Delete user accounts
- **System Settings**: System-wide configuration
  - Website settings
  - Notification settings
  - Payment settings (superadmin only)
  - Pricing settings (superadmin only)

## Role and Plan Indicators

### User Role Badges

In the Account Settings and Dashboard, administrators are shown with special badges:
- **Global Administrator**: Purple badge for superadmins
- **Administrator**: Blue badge for admins
- Regular users don't have a role badge

### Plan Indicators

Subscription plan information is displayed in multiple locations:
- **Dashboard**: Plan usage widget shows current usage against limits
- **Account Settings**: Detailed plan information with features list
- **User List**: (For admins) Shows user plan status

### Feature Availability Indicators

Features that are not available on a user's current plan are:
- Visibly disabled with explanatory tooltips
- Accompanied by upgrade prompts when relevant

## Certificate Sources Indicators

Certificates are displayed with visual indicators showing their sources:

- **Manually Added**: Blue badge
- **Agent Discovered**: Purple badge
- **Scan Discovered**: Green badge

These indicators help users understand where each certificate was discovered, enabling better management of the certificate lifecycle.

## Plan Upgrade Access Points

Users on non-Enterprise plans can access plan upgrade options from multiple locations:

1. **Top Navigation**: Upgrade button for all non-Enterprise regular users
2. **Dashboard**: Plan usage widget with upgrade button
3. **Account Settings**: Plan section with upgrade option
4. **Certificate Limit Notices**: When attempting to exceed plan limits
5. **Pricing Page**: Accessible from multiple points in the application

## Navigation Design Principles

1. **Role-Based Access**: Menu items adapt based on user permissions
2. **Plan-Based Features**: Feature availability respects subscription plan limits
3. **Consistent User Settings**: Personal settings always accessible from the user dropdown
4. **Logical Grouping**: Related functions are grouped together
5. **Progressive Disclosure**: Admin functions are hidden from regular users
6. **Visual Hierarchy**: Primary functions are more prominent than secondary ones

## Recent Updates

Recent updates to the navigation structure include:

1. **Theme Toggle**: Added light/dark mode toggle to improve user experience
2. **Plan-Aware UI**: Updated UI to respect plan limitations and show appropriate upgrade options
3. **Administrator Indicators**: Added clear visual indicators for admin/superadmin roles
4. **Resource Usage Visibility**: Added resource usage indicators to help users monitor their plan limits
5. **Improved Account Settings**: Enhanced account settings page with better plan information
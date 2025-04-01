# Migration from Express.js to Next.js

This document outlines the migration process from the original Express.js application (CertManager) to the Next.js application (CertCop).

## Benefits of the Migration

1. **Improved Developer Experience**
   - Next.js provides a more modern development environment
   - Hot module reloading for faster development iterations
   - Strongly typed components with TypeScript
   - Better code organization with the App Router

2. **Enhanced User Experience**
   - Server components for faster initial page loads
   - Client-side navigation for smoother transitions
   - Automatic image optimization
   - Improved SEO capabilities

3. **Better Performance**
   - Efficient rendering with React Server Components
   - Automatic code splitting
   - Edge runtime support
   - Optimized asset loading

4. **Maintainability**
   - Clear separation of concerns with React components
   - Co-located data fetching and UI rendering
   - Improved state management
   - Better error handling

## Migration Steps

### 1. Database Models

The MongoDB models have been migrated directly with TypeScript type definitions:

- `User.js` → `User.ts`
- `Certificate.js` → `Certificate.ts`
- `Agent.js` → `Agent.ts`
- `AppSetting.js` → `AppSetting.ts`

### 2. Authentication

- Replaced Passport.js with NextAuth.js
- Implemented JWT-based sessions
- Created new login/register pages with React

### 3. API Routes

- Replaced Express routes with Next.js API routes
- Organized API routes by feature
- Added proper TypeScript typing for requests and responses

### 4. Views and UI

- Replaced EJS templates with React components
- Implemented Tailwind CSS for styling
- Created reusable UI components
- Added responsive design for all pages

### 5. File Upload

- Implemented modern file upload with FormData
- Added better error handling and progress indicators
- Simplified the upload flow

### 6. LAN Access

- Configured Next.js server to listen on all network interfaces
- Added LAN setup script for easy configuration
- Ensured proper environment variable setup for network access

## Running Both Applications

During the transition period, both applications can be run simultaneously:

- Original Express app (CertManager): Port 3000
- New Next.js app (CertCop): Port 3001

## Database Compatibility

The new application uses the same MongoDB schema, so both applications can share the same database. However, some new features in the Next.js application may require additional fields or collections.

## Next Steps

1. Complete the migration of all features
2. Add additional features that weren't possible in the Express app
3. Performance testing and optimization
4. User acceptance testing
5. Production deployment with proper CI/CD
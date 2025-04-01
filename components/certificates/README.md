# Certificate Components

This directory contains components used for certificate management in CertCop.

## Components Overview

### CertificateList.tsx

This component renders a table of certificates with expandable rows and pagination.

**Features:**
- Displays certificates in a sortable, filterable table
- Expandable rows for viewing additional details
- Pagination for handling large certificate collections
- Visual status indicators for certificate health
- Action buttons for certificate operations

**Usage:**
```tsx
<CertificateList 
  certificates={formattedCertificates} 
  totalCerts={totalCerts}
  currentPage={page}
  totalPages={totalPages}
/>
```

### CertificateFilters.tsx

This component provides filtering and search capabilities for the certificate list.

**Features:**
- Search input for finding certificates by text
- Issuer dropdown for filtering by certificate authority
- Sorting options for different certificate attributes
- Direction toggle for ascending/descending sort
- Reset button for clearing all filters

**Usage:**
```tsx
<CertificateFilters 
  issuers={uniqueIssuers} 
  currentIssuer={issuerFilter} 
  searchQuery={searchQuery}
  sortBy={sortBy}
  sortDir={sortDir}
/>
```

### AddCertificateForm.tsx

Form component for manually adding new certificates.

**Features:**
- Form validation for required fields
- Dropdown options for common issuers and algorithms
- Date validation for certificate validity period
- Tag support for certificate organization
- Notes field for additional information

**Usage:**
```tsx
<AddCertificateForm userId={session.user.id} />
```

### ImportCertificatesForm.tsx

Form component for importing certificates in bulk.

**Features:**
- Multiple import methods (file upload, JSON, paste)
- Support for different file formats (CSV, JSON, PEM)
- Option to skip duplicates
- Tag application to imported certificates

**Usage:**
```tsx
<ImportCertificatesForm userId={session.user.id} />
```

### CertificateScannerForm.tsx

Form component for configuring and running certificate scanners.

**Features:**
- Multiple scan methods (domain list, file, agent)
- Advanced scan configuration options
- Real-time scan results display
- Integration with agent system for internal scanning

**Usage:**
```tsx
<CertificateScannerForm userId={session.user.id} agents={formattedAgents} />
```

## Data Flow

These components interact with the following API endpoints:

- `/api/certificates`: CRUD operations for certificates
- `/api/certificates/scan`: Running certificate scanners
- `/api/certificates/import`: Batch importing certificates

## State Management

- Form components use React's useState for local state
- List and filter components use URL parameters for persistent state
- Filter changes trigger URL updates for shareable filtered views

## Error Handling

All components include proper error handling for:
- API request failures
- Form validation errors
- File upload issues
- Scan failures

## Accessibility

- All form fields have proper labels
- Interactive elements have appropriate ARIA attributes
- Color contrast meets WCAG standards
- Keyboard navigation is supported throughout

## Development Guidelines

- Maintain consistent naming conventions
- Keep components focused on a single responsibility
- Use TypeScript interfaces for props and data structures
- Document complex logic with code comments
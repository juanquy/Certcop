# Dashboard Components

This directory contains components used in the CertCop dashboard.

## Components Overview

### AnalyticsSummary.tsx

This component renders the analytics cards at the top of the dashboard.

**Features:**
- Displays KPI cards for certificate metrics
- Fetches real-time statistics from the API
- Calculates derived metrics (percentages, ratings, etc.)
- Gracefully handles loading states and errors

**Usage:**
```tsx
<AnalyticsSummary />
```

### CertificateChart.tsx

This file contains three chart components for visualizing certificate data:

1. **CertificateStatusChart**: Doughnut chart showing certificate status distribution
2. **ExpirationTimelineChart**: Line chart showing certificate expirations by month
3. **CertificateTypeChart**: Doughnut chart showing certificate types

**Usage:**
```tsx
<div className="h-64">
  <CertificateStatusChart />
</div>

<div className="h-64">
  <ExpirationTimelineChart />
</div>

<div className="h-64">
  <CertificateTypeChart />
</div>
```

### RecentActivity.tsx

This component displays a timeline of recent activities in the system.

**Features:**
- Shows various activity types with distinct icons
- Displays timestamps and activity descriptions
- Supports different activity categories (scan, alert, renewal, warning, agent)

**Usage:**
```tsx
<RecentActivity />
```

## Data Flow

These components fetch data from the following API endpoints:

- `/api/statistics/certificates`: Overall certificate statistics
- `/api/certificates`: Recent certificates data
- `/api/activity`: System activity data (in development)

## Styling Notes

- All components use Tailwind CSS for styling
- Charts are rendered using Chart.js with react-chartjs-2
- Components are responsive and adapt to different screen sizes
- Dark mode support is implemented throughout

## Development Guidelines

- Keep chart sizes reasonable for readability
- Use consistent color schemes across visualizations
- Ensure proper loading states and error handling
- Maintain accessibility standards for all interactive elements
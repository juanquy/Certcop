import { redirect } from 'next/navigation';

// Export dynamic to ensure this page is always generated at runtime
export const dynamic = 'force-dynamic';

// Set metadata for the page
export const metadata = {
  title: 'CertCop - SSL Certificate Monitoring',
  description: 'Discover, monitor and manage SSL/TLS certificates across your infrastructure',
};

// Simplified version that redirects to the static landing page for now
// This avoids the errors with dynamic component loading and JavaScript parsing
export default function Home() {
  // Redirect to the static landing page 
  redirect('/static-landing.html');
}
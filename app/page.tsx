import { redirect } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import LandingThemeToggle from '@/components/layout/LandingThemeToggle';
import LandingPageContent from '@/components/landing/LandingPageContent';

// Export dynamic to ensure this page is always generated at runtime
export const dynamic = 'force-dynamic';

// Set metadata for the page
export const metadata = {
  title: 'CertCop - SSL Certificate Monitoring',
  description: 'Discover, monitor and manage SSL/TLS certificates across your infrastructure',
};

export default function Home() {
  try {
    // Try to render the LandingPageContent component with properly loaded scripts
    return (
      <>
        <LandingPageContent />
        
        {/* Load scripts with proper Next.js Script component for better error handling */}
        <Script 
          src={`/register-sw.js?v=${Date.now()}`}
          strategy="lazyOnload"
          onError={(e) => {
            console.error('Error loading service worker registration script:', e);
          }}
        />
        
        <Script 
          src={`/clear-image-cache.js?v=${Date.now()}`}
          strategy="lazyOnload"
          onError={(e) => {
            console.error('Error loading cache clearing script:', e);
          }}
        />
      </>
    );
  } catch (error) {
    console.error('Error rendering landing page:', error);
    // If there's an error, redirect to the static landing page
    redirect('/static-landing.html');
  }
}
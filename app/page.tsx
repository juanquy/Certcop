import { redirect } from 'next/navigation';
import Link from 'next/link';
import dynamicImport from 'next/dynamic';
import LandingThemeToggle from '@/components/layout/LandingThemeToggle';

// Export dynamic to ensure this page is always generated at runtime
export const dynamic = 'force-dynamic';

// Set metadata for the page
export const metadata = {
  title: 'CertCop - SSL Certificate Monitoring',
  description: 'Discover, monitor and manage SSL/TLS certificates across your infrastructure',
};

// Dynamically import the LandingPageContent with SSR disabled
// This prevents server-side rendering errors when using window object
const LandingPageContent = dynamicImport(
  () => import('@/components/landing/LandingPageContent'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex justify-center items-center min-h-screen bg-blue-600 text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-xl">Loading CertCop...</p>
        </div>
      </div>
    )
  }
);

export default function Home() {
  try {
    // Render the dynamically imported LandingPageContent with scripts
    return (
      <>
        <LandingPageContent />
        {/* Script tags will be loaded on the client side only */}
        <script src="/register-sw.js" defer type="application/javascript" />
        <script src="/clear-image-cache.js" defer type="application/javascript" />
      </>
    );
  } catch (error) {
    console.error('Error rendering landing page:', error);
    // If there's an error, redirect to the static landing page
    redirect('/static-landing.html');
  }
}
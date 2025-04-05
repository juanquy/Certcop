import { redirect } from 'next/navigation';
import Link from 'next/link';
import LandingThemeToggle from '@/components/layout/LandingThemeToggle';
import LandingPageContent from '@/components/landing/LandingPageContent';

// Export dynamic to ensure this page is always generated at runtime
export const dynamic = 'force-dynamic';

export default function Home() {
  try {
    // Try to render the LandingPageContent component
    return <LandingPageContent />;
  } catch (error) {
    // If there's an error, redirect to the static landing page
    redirect('/static-landing.html');
  }
}
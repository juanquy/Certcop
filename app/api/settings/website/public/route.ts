import { NextRequest, NextResponse } from 'next/server';
import AppSetting from '@/models/AppSetting';
import dbConnect from '@/lib/dbConnect';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

// Default settings in case none are saved in the database
const defaultLandingPageSettings = {
  hero: {
    title: 'Never Miss a Certificate Expiration Again',
    description: 'CertCop helps system administrators discover, monitor, and manage SSL/TLS certificates across all your servers - local and remote.',
    ctaButtonText: 'Get Started',
    secondaryButtonText: 'View Plans',
  },
  appearance: {
    primaryColor: '#2563eb', // blue-600
    secondaryColor: '#1e40af', // blue-800
    accentColor: '#ffffff', // white
    backgroundColor: '#f3f4f6', // gray-100
    logoUrl: '/placeholder.png',
    heroImageUrl: '/placeholder.png',
    transparency: 100,
  },
  features: [
    {
      id: '1',
      title: 'Certificate Discovery',
      description: 'Automatically scan your servers to find and catalog all SSL/TLS certificates.',
      iconType: 'search',
    },
    {
      id: '2',
      title: 'Expiration Monitoring',
      description: 'Get notified before certificates expire to prevent service outages.',
      iconType: 'notification',
    },
    {
      id: '3',
      title: 'Lifecycle Management',
      description: 'Manage the entire certificate lifecycle from issuance to renewal.',
      iconType: 'refresh',
    },
  ],
};

const defaultPricingSettings = {
  plans: [
    {
      id: 'free',
      name: 'Free',
      code: 'FREE',
      price: '$0',
      billingCycle: 'Monthly',
      description: 'Basic certificate monitoring for small websites',
      featured: false,
      features: [
        'Up to 3 certificates',
        'Limited to 1 user',
        'Up to 3 servers',
        'Email alerts',
        'Basic dashboard',
      ],
      limits: {
        certificates: 3,
        users: 1,
        servers: 3,
        automatedRenewals: false,
        apiAccess: false
      }
    },
    {
      id: 'basic',
      name: 'Basic',
      code: 'BASIC',
      price: '$9.99',
      billingCycle: 'Monthly/Yearly',
      description: 'Essential certificate management for growing websites',
      yearlyDiscount: 10,
      featured: false,
      features: [
        'Up to 10 certificates',
        'Limited to 1 user',
        'Up to 5 servers',
        'Email alerts',
        'Dashboard access',
        'Certificate inventory',
      ],
      limits: {
        certificates: 10,
        users: 1,
        servers: 5,
        automatedRenewals: false,
        apiAccess: false
      }
    },
    {
      id: 'pro',
      name: 'Professional',
      code: 'PRO',
      price: '$19.99',
      billingCycle: 'Monthly/Yearly',
      description: 'Advanced certificate management for business websites',
      yearlyDiscount: 15,
      featured: true,
      features: [
        'Up to 25 certificates',
        'Up to 3 users',
        'Up to 15 servers',
        'Email alerts',
        'Advanced dashboard',
        'Certificate inventory',
        'Renewal scheduling',
        'API access',
        'Automated renewals',
      ],
      limits: {
        certificates: 25,
        users: 3,
        servers: 15,
        automatedRenewals: true,
        apiAccess: true
      }
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      code: 'ENTERPRISE',
      price: '$49.99',
      billingCycle: 'Monthly/Yearly',
      description: 'Complete certificate management solution for organizations',
      yearlyDiscount: 20,
      featured: false,
      features: [
        'Unlimited certificates',
        'Up to 10 users',
        'Unlimited servers',
        'Priority email alerts',
        'Advanced dashboard',
        'Certificate inventory',
        'Renewal automation',
        'Priority support',
        'API access',
      ],
      limits: {
        certificates: -1, // -1 for unlimited
        users: 10,
        servers: -1, // -1 for unlimited
        automatedRenewals: true,
        apiAccess: true
      }
    },
  ],
  discounts: {
    enableAnnualDiscount: true,
    annualDiscountPercentage: 20,
  },
};

// GET public settings
export async function GET(request: NextRequest) {
  try {
    // Get timestamp for cache busting
    const timestamp = Date.now();
    
    await dbConnect();
    
    // Get landing page settings
    const landingPageSettings = await AppSetting.getByCategory('landingPage');
    
    // Get pricing settings
    const pricingSettings = await AppSetting.getByCategory('pricingPage');
    
    // Process the settings to add cache busting parameters to image URLs
    const processedLandingPageSettings = landingPageSettings?.settings || defaultLandingPageSettings;
    
    // Add cache busting parameters to image URLs
    if (processedLandingPageSettings.appearance) {
      if (processedLandingPageSettings.appearance.logoUrl) {
        // Remove any existing query parameters
        const baseLogoUrl = processedLandingPageSettings.appearance.logoUrl.split('?')[0];
        // Add unique timestamp and random value
        processedLandingPageSettings.appearance.logoUrl = `${baseLogoUrl}?t=${timestamp}&r=${Math.random()}`;
      }
      
      if (processedLandingPageSettings.appearance.heroImageUrl) {
        // Remove any existing query parameters
        const baseHeroUrl = processedLandingPageSettings.appearance.heroImageUrl.split('?')[0];
        // Add unique timestamp and random value
        processedLandingPageSettings.appearance.heroImageUrl = `${baseHeroUrl}?t=${timestamp}&r=${Math.random()}`;
      }
    }
    
    // Prepare the response settings
    const responseSettings = {
      landingPage: processedLandingPageSettings,
      pricingPage: pricingSettings?.settings || defaultPricingSettings,
    };
    
    // Log the image URLs for debugging
    console.log('[API] Returning logoUrl with cache busting:', responseSettings.landingPage.appearance?.logoUrl);
    console.log('[API] Returning heroImageUrl with cache busting:', responseSettings.landingPage.appearance?.heroImageUrl);
    
    // Create the response
    const response = NextResponse.json(responseSettings);
    
    // Add aggressive cache control headers
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    response.headers.set('Surrogate-Control', 'no-store');
    response.headers.set('X-CertCop-Cache-Buster', `${timestamp}`);
    
    return response;
  } catch (error) {
    console.error('Error fetching public website settings:', error);
    return NextResponse.json({ error: 'Failed to fetch website settings' }, { status: 500 });
  }
}
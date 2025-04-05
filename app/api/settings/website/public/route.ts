import { NextResponse } from 'next/server';
import AppSetting from '@/models/AppSetting';
import dbConnect from '@/lib/dbConnect';

// Public endpoint for website settings
// Does not require authentication
export async function GET() {
  try {
    await dbConnect();
    
    // Get landing page settings
    const landingPageSettings = await AppSetting.getByCategory('landingPage');
    
    // Get pricing settings
    const pricingSettings = await AppSetting.getByCategory('pricingPage');
    
    // Process image URLs to ensure they are correctly formatted
    const landingPageData = landingPageSettings?.settings || defaultLandingPageSettings;
    
    // Add timestamp to log for debugging
    console.log('[API] Returning hero image URL:', landingPageData.appearance?.heroImageUrl);
    console.log('[API] Returning logo URL:', landingPageData.appearance?.logoUrl);
    
    // Get metadata for content hashes if available
    const metadata = landingPageSettings?.metadata || new Map();
    
    // Process the data to include content hashes for images
    // This creates a new structure with hash information for the client
    const processedLandingPageData = JSON.parse(JSON.stringify(landingPageData));
    
    // Add content hashes to appearance settings if they exist
    if (processedLandingPageData.appearance) {
      // For logo image
      if (processedLandingPageData.appearance.logoUrl) {
        const logoHash = metadata.get('appearance.logoUrl_hash');
        if (logoHash) {
          processedLandingPageData.appearance.logoUrl_hash = logoHash;
        }
      }
      
      // For hero image
      if (processedLandingPageData.appearance.heroImageUrl) {
        const heroHash = metadata.get('appearance.heroImageUrl_hash');
        if (heroHash) {
          processedLandingPageData.appearance.heroImageUrl_hash = heroHash;
        }
      }
    }
    
    // Create response with enhanced cache control
    const response = NextResponse.json({
      landingPage: processedLandingPageData,
      pricingPage: pricingSettings?.settings || defaultPricingSettings,
      timestamp: Date.now(), // Include timestamp for client-side cache busting
      contentHashes: {
        logoUrl: metadata.get('appearance.logoUrl_hash') || '',
        heroImageUrl: metadata.get('appearance.heroImageUrl_hash') || ''
      }
    });
    
    // Add aggressive cache busting headers
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    response.headers.set('Surrogate-Control', 'no-store');
    response.headers.set('Vary', '*');
    
    return response;
  } catch (error) {
    console.error('Error fetching public website settings:', error);
    return NextResponse.json({ error: 'Failed to fetch website settings' }, { status: 500 });
  }
}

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
    logoUrl: '/images/ssl-certificate.png',
    heroImageUrl: '/images/dashboard.png',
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
      price: '$0',
      description: 'Perfect for small teams or personal projects.',
      featured: false,
      features: [
        'Up to 3 certificates',
        'Basic monitoring',
        'Email alerts for expiration',
        'Community support',
      ],
    },
    {
      id: 'basic',
      name: 'Basic',
      price: '$9.99',
      description: 'For freelancers and small businesses.',
      featured: false,
      features: [
        'Up to 10 certificates',
        'Enhanced monitoring',
        'Email alerts for expiration',
        'Certificate renewal reminders',
        'Standard support',
        '7-day history',
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '$19.99',
      description: 'For growing businesses with advanced certificate needs.',
      featured: true,
      features: [
        'Up to 50 certificates',
        'Advanced monitoring',
        'Email and SMS alerts',
        'Certificate renewal assistance',
        'Priority support',
        '30-day certificate logs and history',
        'Basic reporting',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: '$49.99',
      description: 'Custom certificate management for organizations.',
      featured: false,
      features: [
        'Unlimited certificates',
        'Premium monitoring',
        'Multi-channel alerts',
        'Automated certificate renewal',
        'Dedicated support',
        'API access',
        'Custom integrations',
        'SLA guarantees',
        'Advanced analytics',
      ],
    },
  ],
  discounts: {
    enableAnnualDiscount: true,
    annualDiscountPercentage: 20,
  },
};

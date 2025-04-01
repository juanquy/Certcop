import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import AppSetting from '@/models/AppSetting';
import dbConnect from '@/lib/dbConnect';

// GET settings
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    // Verify user is authenticated and is an admin
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    await dbConnect();
    
    // Get landing page settings
    const landingPageSettings = await AppSetting.getByCategory('landingPage');
    
    // Get pricing settings
    const pricingSettings = await AppSetting.getByCategory('pricingPage');
    
    return NextResponse.json({
      landingPage: landingPageSettings?.settings || defaultLandingPageSettings,
      pricingPage: pricingSettings?.settings || defaultPricingSettings,
    });
  } catch (error) {
    console.error('Error fetching website settings:', error);
    return NextResponse.json({ error: 'Failed to fetch website settings' }, { status: 500 });
  }
}

// POST to update settings
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Verify user is authenticated and is an admin
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    const data = await request.json();
    
    // Validate incoming data
    if (!data) {
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 });
    }
    
    await dbConnect();
    
    // Update landing page settings if provided
    if (data.landingPage) {
      await AppSetting.updateByCategory('landingPage', data.landingPage, session.user.id);
    }
    
    // Update pricing settings if provided
    if (data.pricingPage) {
      await AppSetting.updateByCategory('pricingPage', data.pricingPage, session.user.id);
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating website settings:', error);
    return NextResponse.json({ error: 'Failed to update website settings' }, { status: 500 });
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
    logoUrl: '/logo.png',
    heroImageUrl: '/hero-image.png',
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
'use client';

import { useEffect, useState } from 'react';

// Define types for settings
interface LandingPageSettings {
  hero?: {
    title?: string;
    description?: string;
    ctaButtonText?: string;
    secondaryButtonText?: string;
  };
  appearance?: {
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    backgroundColor?: string;
    logoUrl?: string;
    heroImageUrl?: string;
    transparency?: number;
  };
  features?: Array<{
    id: string;
    title: string;
    description: string;
    iconType: string;
  }>;
}

interface PricingSettings {
  plans?: Array<{
    id: string;
    name: string;
    code?: string;
    price: string;
    billingCycle?: string;
    description: string;
    yearlyDiscount?: number;
    featured: boolean;
    features: string[];
    limits?: {
      certificates: number;
      users: number;
      servers: number;
      automatedRenewals: boolean;
      apiAccess: boolean;
    };
  }>;
  discounts?: {
    enableAnnualDiscount: boolean;
    annualDiscountPercentage: number;
  };
}

interface SiteSettingsProps {
  children: React.ReactNode;
}

export function SiteSettingsProvider({ children }: SiteSettingsProps) {
  const [landingPageSettings, setLandingPageSettings] = useState<LandingPageSettings>({});
  const [pricingSettings, setPricingSettings] = useState<PricingSettings>({});
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 3;
  const retryDelay = 1000; // 1 second delay between retries

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch('/api/settings/website/public');
        
        if (!response.ok) {
          throw new Error('Failed to fetch public website settings');
        }
        
        const data = await response.json();
        
        if (data.landingPage) {
          setLandingPageSettings(data.landingPage);
        }
        
        if (data.pricingPage) {
          setPricingSettings(data.pricingPage);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading public website settings:', error);
        
        // Retry logic
        if (retryCount < maxRetries) {
          console.log(`Retrying fetch settings (${retryCount + 1}/${maxRetries})...`);
          setTimeout(() => {
            setRetryCount(prevCount => prevCount + 1);
          }, retryDelay);
        } else {
          console.error('Max retries reached. Using default settings.');
          // After max retries, just show content with defaults
          setIsLoading(false);
        }
      }
    };
    
    fetchSettings();
  }, [retryCount]);

  // Provide settings to the site via CSS variables
  useEffect(() => {
    if (landingPageSettings?.appearance) {
      const root = document.documentElement;
      
      if (landingPageSettings.appearance.primaryColor) {
        root.style.setProperty('--primary-color', landingPageSettings.appearance.primaryColor);
      }
      
      if (landingPageSettings.appearance.secondaryColor) {
        root.style.setProperty('--secondary-color', landingPageSettings.appearance.secondaryColor);
      }
      
      if (landingPageSettings.appearance.accentColor) {
        root.style.setProperty('--accent-color', landingPageSettings.appearance.accentColor);
      }
      
      if (landingPageSettings.appearance.backgroundColor) {
        root.style.setProperty('--background-color', landingPageSettings.appearance.backgroundColor);
      }
      
      if (landingPageSettings.appearance.transparency) {
        root.style.setProperty(
          '--transparency', 
          `${landingPageSettings.appearance.transparency / 100}`
        );
      }
    }
  }, [landingPageSettings]);

  // If loading takes more than 3 seconds, show content anyway to prevent complete freezing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (isLoading) {
        console.log('Loading timeout reached, showing content with defaults');
        setIsLoading(false);
      }
    }, 3000); // 3 seconds timeout
    
    return () => clearTimeout(timeoutId);
  }, [isLoading]);

  // Pass settings to the context or children
  return (
    <div className={`site-settings ${isLoading ? 'site-settings-loading' : ''}`}>
      {children}
      {isLoading && <div className="loading-placeholder fixed top-0 left-0 w-full h-full flex items-center justify-center bg-white bg-opacity-80 dark:bg-gray-900 dark:bg-opacity-80 z-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-700 dark:text-gray-300">Loading site settings...</p>
        </div>
      </div>}
    </div>
  );
}

// Default landing page settings
const defaultLandingPageSettings: LandingPageSettings = {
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
  ]
};

// Hooks to access settings
export function useLandingPageSettings() {
  const [settings, setSettings] = useState<LandingPageSettings>(defaultLandingPageSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 2;
  
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/settings/website/public');
        
        if (!response.ok) {
          throw new Error('Failed to fetch public website settings');
        }
        
        const data = await response.json();
        
        if (data.landingPage) {
          setSettings(data.landingPage);
        }
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading landing page settings:', error);
        
        if (retryCount < maxRetries) {
          setTimeout(() => {
            setRetryCount(prevCount => prevCount + 1);
          }, 1000);
        } else {
          // After max retries, use default settings
          setIsLoading(false);
        }
      }
    };
    
    fetchSettings();
  }, [retryCount]);
  
  return settings;
}

// Default pricing settings
const defaultPricingSettings: PricingSettings = {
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

export function usePricingSettings() {
  const [settings, setSettings] = useState<PricingSettings>(defaultPricingSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const maxRetries = 2;
  
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/settings/website/public');
        
        if (!response.ok) {
          throw new Error('Failed to fetch public website settings');
        }
        
        const data = await response.json();
        
        if (data.pricingPage) {
          setSettings(data.pricingPage);
        }
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading pricing settings:', error);
        
        if (retryCount < maxRetries) {
          setTimeout(() => {
            setRetryCount(prevCount => prevCount + 1);
          }, 1000);
        } else {
          // After max retries, use default settings
          setIsLoading(false);
        }
      }
    };
    
    fetchSettings();
  }, [retryCount]);
  
  return settings;
}
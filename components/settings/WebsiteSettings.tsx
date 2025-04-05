'use client';

import { useState, useEffect } from 'react';
import { Tab } from '@headlessui/react';
import { useSession } from 'next-auth/react';

// Define types for settings
interface LandingPageSettings {
  hero: {
    title: string;
    description: string;
    ctaButtonText: string;
    secondaryButtonText: string;
  };
  appearance: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    backgroundColor: string;
    logoUrl: string;
    heroImageUrl: string;
    transparency: number;
  };
  features: Array<{
    id: string;
    title: string;
    description: string;
    iconType: string;
  }>;
}

interface PricingSettings {
  plans: Array<{
    id: string;
    name: string;
    price: string;
    description: string;
    featured: boolean;
    features: string[];
  }>;
  discounts: {
    enableAnnualDiscount: boolean;
    annualDiscountPercentage: number;
  };
}

export default function WebsiteSettings() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin' || session?.user?.role === 'superadmin';
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Default values for landing page settings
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
  
  // Initialize state with the default values
  const [landingPageSettings, setLandingPageSettings] = useState<LandingPageSettings>(defaultLandingPageSettings);

  // Default values for pricing settings
  const defaultPricingSettings: PricingSettings = {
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
  
  // Initialize pricing settings with defaults
  const [pricingSettings, setPricingSettings] = useState<PricingSettings>(defaultPricingSettings);

  // Handle hero section changes
  const handleHeroChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setLandingPageSettings(prev => ({
      ...prev,
      hero: {
        ...prev.hero,
        [name]: value,
      },
    }));
  };

  // Handle appearance changes
  const handleAppearanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const numValue = type === 'range' ? parseInt(value) : value;
    
    setLandingPageSettings(prev => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        [name]: numValue,
      },
    }));
  };

  // Handle feature changes
  const handleFeatureChange = (id: string, field: string, value: string) => {
    setLandingPageSettings(prev => ({
      ...prev,
      features: prev.features.map(feature => 
        feature.id === id ? { ...feature, [field]: value } : feature
      ),
    }));
  };

  // Handle pricing plan changes
  const handlePlanChange = (id: string, field: string, value: any) => {
    setPricingSettings(prev => ({
      ...prev,
      plans: prev.plans.map(plan => 
        plan.id === id ? { ...plan, [field]: value } : plan
      ),
    }));
  };

  // Handle plan feature changes
  const handlePlanFeatureChange = (planId: string, index: number, value: string) => {
    setPricingSettings(prev => ({
      ...prev,
      plans: prev.plans.map(plan => {
        if (plan.id === planId) {
          const updatedFeatures = [...plan.features];
          updatedFeatures[index] = value;
          return { ...plan, features: updatedFeatures };
        }
        return plan;
      }),
    }));
  };

  // Handle discount changes
  const handleDiscountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setPricingSettings(prev => ({
      ...prev,
      discounts: {
        ...prev.discounts,
        [name]: type === 'checkbox' ? checked : parseInt(value),
      },
    }));
  };

  // Enhanced file upload handler with content-based hashing for optimal caching
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      console.log(`Uploading ${fieldName}: ${file.name}`);
      
      // Create FormData and append the file
      const formData = new FormData();
      formData.append('file', file);
      
      // Add the field name to help with tracking
      formData.append('fieldName', fieldName);
      
      // Upload the file with cache-busting parameter and a unique request ID
      const timestamp = Date.now();
      const requestId = Math.random().toString(36).substring(2, 10);
      const response = await fetch(`/api/upload?t=${timestamp}&rid=${requestId}`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }
      
      const data = await response.json();
      console.log(`Upload successful. File details:`, data);
      
      // Use the versioned path which includes content hash for cache busting
      const imagePath = data.versionedPath || data.filePath;
      
      // Update the state with the new file path
      setLandingPageSettings(prev => ({
        ...prev,
        appearance: {
          ...prev.appearance,
          [fieldName]: data.filePath, // Store the clean path in the database
          [`${fieldName}_hash`]: data.contentHash || '', // Store the content hash separately
        },
      }));
      
      // If the service worker is registered, tell it to clear image cache
      if (window.clearImageCacheViaSW) {
        window.clearImageCacheViaSW();
      }
      
      // Force reload image previews with the new hash
      const previewImages = document.querySelectorAll(`img[src*="${fieldName}"]`);
      previewImages.forEach(img => {
        // Use the versioned path directly
        img.setAttribute('src', `${data.filePath}?v=${data.contentHash || timestamp}`);
      });
      
      // Show a success message
      alert(`File "${file.name}" uploaded successfully!`);
      
    } catch (error) {
      console.error('Error uploading file:', error);
      alert(`Error uploading file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // API save handler
  const handleSave = async () => {
    try {
      const response = await fetch('/api/settings/website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          landingPage: landingPageSettings,
          pricingPage: pricingSettings,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save settings');
      }

      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert(`Error saving settings: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Add a new feature
  const addFeature = () => {
    const newId = `${Date.now()}`;
    setLandingPageSettings(prev => ({
      ...prev,
      features: [
        ...prev.features,
        {
          id: newId,
          title: 'New Feature',
          description: 'Description of the new feature',
          iconType: 'star',
        },
      ],
    }));
  };

  // Remove a feature
  const removeFeature = (id: string) => {
    setLandingPageSettings(prev => ({
      ...prev,
      features: prev.features.filter(feature => feature.id !== id),
    }));
  };

  // Add a plan feature
  const addPlanFeature = (planId: string) => {
    setPricingSettings(prev => ({
      ...prev,
      plans: prev.plans.map(plan => {
        if (plan.id === planId) {
          return {
            ...plan,
            features: [...plan.features, 'New feature'],
          };
        }
        return plan;
      }),
    }));
  };

  // Remove a plan feature
  const removePlanFeature = (planId: string, index: number) => {
    setPricingSettings(prev => ({
      ...prev,
      plans: prev.plans.map(plan => {
        if (plan.id === planId) {
          const updatedFeatures = [...plan.features];
          updatedFeatures.splice(index, 1);
          return { ...plan, features: updatedFeatures };
        }
        return plan;
      }),
    }));
  };
  
  // Load settings from API
  useEffect(() => {
    if (isAdmin) {
      const fetchSettings = async () => {
        try {
          setIsLoading(true);
          const response = await fetch('/api/settings/website');
          
          if (!response.ok) {
            throw new Error('Failed to fetch website settings');
          }
          
          const data = await response.json();
          
          if (data.landingPage) {
            setLandingPageSettings(data.landingPage);
          }
          
          if (data.pricingPage) {
            setPricingSettings(data.pricingPage);
          }
          
          setError(null);
        } catch (error) {
          console.error('Error loading website settings:', error);
          setError('Failed to load settings. Using default values.');
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchSettings();
    } else {
      setIsLoading(false);
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="text-center p-6 bg-red-50 dark:bg-red-900 rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-red-800 dark:text-red-200">
          Access Denied
        </h3>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          You don't have permission to access this section. Please contact an administrator if you believe this is an error.
        </p>
      </div>
    );
  }
  
  if (isLoading) {
    return (
      <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-700 dark:text-gray-300">
          Loading website settings...
        </p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-6 bg-yellow-50 dark:bg-yellow-900 rounded-lg shadow-md mb-4">
        <h3 className="text-lg font-medium text-yellow-800 dark:text-yellow-200">
          Warning
        </h3>
        <p className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
          {error} You can continue with default settings.
        </p>
        <button 
          onClick={() => setError(null)} 
          className="mt-4 px-4 py-2 bg-yellow-200 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-200 rounded-md hover:bg-yellow-300 dark:hover:bg-yellow-700"
        >
          Continue
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg">
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          Website Customization Settings
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          Customize the appearance and content of public pages.
        </p>
      </div>

      <Tab.Group>
        <Tab.List className="flex p-1 bg-gray-100 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
          <Tab
            className={({ selected }) =>
              `w-full py-2.5 px-3 rounded-t-lg leading-5 focus:outline-none ${
                selected
                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 font-medium border-t border-l border-r border-gray-200 dark:border-gray-600'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`
            }
          >
            Landing Page
          </Tab>
          <Tab
            className={({ selected }) =>
              `w-full py-2.5 px-3 rounded-t-lg leading-5 focus:outline-none ${
                selected
                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 font-medium border-t border-l border-r border-gray-200 dark:border-gray-600'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`
            }
          >
            Pricing Page
          </Tab>
          <Tab
            className={({ selected }) =>
              `w-full py-2.5 px-3 rounded-t-lg leading-5 focus:outline-none ${
                selected
                  ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 font-medium border-t border-l border-r border-gray-200 dark:border-gray-600'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`
            }
          >
            Preview
          </Tab>
        </Tab.List>
        <Tab.Panels>
          {/* Landing Page Settings */}
          <Tab.Panel className="p-4">
            <div className="space-y-6">
              {/* Hero Section Settings */}
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Hero Section
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Title
                    </label>
                    <textarea
                      id="title"
                      name="title"
                      rows={2}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      value={landingPageSettings?.hero?.title || ''}
                      onChange={handleHeroChange}
                    />
                  </div>
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Description
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={3}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      value={landingPageSettings?.hero?.description || ''}
                      onChange={handleHeroChange}
                    />
                  </div>
                  <div>
                    <label htmlFor="ctaButtonText" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Primary Button Text
                    </label>
                    <input
                      type="text"
                      id="ctaButtonText"
                      name="ctaButtonText"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      value={landingPageSettings?.hero?.ctaButtonText || ''}
                      onChange={handleHeroChange}
                    />
                  </div>
                  <div>
                    <label htmlFor="secondaryButtonText" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Secondary Button Text
                    </label>
                    <input
                      type="text"
                      id="secondaryButtonText"
                      name="secondaryButtonText"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      value={landingPageSettings?.hero?.secondaryButtonText || ''}
                      onChange={handleHeroChange}
                    />
                  </div>
                </div>
              </div>

              {/* Appearance Settings */}
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Appearance
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="primaryColor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Primary Color
                    </label>
                    <div className="mt-1 flex items-center">
                      <input
                        type="color"
                        id="primaryColor"
                        name="primaryColor"
                        className="w-10 h-10 rounded-md border border-gray-300 shadow-sm"
                        value={landingPageSettings?.appearance?.primaryColor || '#2563eb'}
                        onChange={handleAppearanceChange}
                      />
                      <input
                        type="text"
                        className="ml-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={landingPageSettings?.appearance?.primaryColor || '#2563eb'}
                        onChange={handleAppearanceChange}
                        name="primaryColor"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="secondaryColor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Secondary Color
                    </label>
                    <div className="mt-1 flex items-center">
                      <input
                        type="color"
                        id="secondaryColor"
                        name="secondaryColor"
                        className="w-10 h-10 rounded-md border border-gray-300 shadow-sm"
                        value={landingPageSettings?.appearance?.secondaryColor || '#1e40af'}
                        onChange={handleAppearanceChange}
                      />
                      <input
                        type="text"
                        className="ml-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={landingPageSettings?.appearance?.secondaryColor || '#1e40af'}
                        onChange={handleAppearanceChange}
                        name="secondaryColor"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="accentColor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Accent Color
                    </label>
                    <div className="mt-1 flex items-center">
                      <input
                        type="color"
                        id="accentColor"
                        name="accentColor"
                        className="w-10 h-10 rounded-md border border-gray-300 shadow-sm"
                        value={landingPageSettings?.appearance?.accentColor || '#ffffff'}
                        onChange={handleAppearanceChange}
                      />
                      <input
                        type="text"
                        className="ml-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={landingPageSettings?.appearance?.accentColor || '#ffffff'}
                        onChange={handleAppearanceChange}
                        name="accentColor"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="backgroundColor" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Background Color
                    </label>
                    <div className="mt-1 flex items-center">
                      <input
                        type="color"
                        id="backgroundColor"
                        name="backgroundColor"
                        className="w-10 h-10 rounded-md border border-gray-300 shadow-sm"
                        value={landingPageSettings?.appearance?.backgroundColor || '#f3f4f6'}
                        onChange={handleAppearanceChange}
                      />
                      <input
                        type="text"
                        className="ml-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        value={landingPageSettings?.appearance?.backgroundColor || '#f3f4f6'}
                        onChange={handleAppearanceChange}
                        name="backgroundColor"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="logoUpload" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Logo Image
                    </label>
                    <div className="mt-1 flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                        {landingPageSettings.appearance.logoUrl ? (
                          <div className="relative w-full h-full">
                            <img 
                              src={`${landingPageSettings.appearance.logoUrl}${
                                landingPageSettings.appearance.logoUrl_hash 
                                  ? `?v=${landingPageSettings.appearance.logoUrl_hash}` 
                                  : `?t=${Date.now()}`
                              }`} 
                              alt="Logo preview" 
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                console.error('Error loading logo preview:', e);
                                e.currentTarget.src = '/placeholder.png';
                              }}
                              loading="eager"
                              importance="high"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500 dark:text-gray-400 text-center">No logo</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          type="file"
                          id="logoUpload"
                          className="block w-full text-sm text-gray-500 dark:text-gray-400
                            file:mr-4 file:py-2 file:px-4
                            file:rounded-md file:border-0
                            file:text-sm file:font-medium
                            file:bg-blue-50 file:text-blue-700
                            dark:file:bg-blue-900 dark:file:text-blue-200
                            hover:file:bg-blue-100 dark:hover:file:bg-blue-800"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, 'logoUrl')}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="heroImageUpload" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Hero Image
                    </label>
                    <div className="mt-1 flex items-center space-x-4">
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                        {landingPageSettings.appearance.heroImageUrl ? (
                          <div className="relative w-full h-full">
                            <img 
                              src={`${landingPageSettings.appearance.heroImageUrl}${
                                landingPageSettings.appearance.heroImageUrl_hash 
                                  ? `?v=${landingPageSettings.appearance.heroImageUrl_hash}` 
                                  : `?t=${Date.now()}`
                              }`}
                              alt="Hero image preview" 
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                console.error('Error loading hero image preview:', e);
                                e.currentTarget.src = '/placeholder.png';
                              }}
                              loading="eager"
                              importance="high"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500 dark:text-gray-400 text-center">No image</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <input
                          type="file"
                          id="heroImageUpload"
                          className="block w-full text-sm text-gray-500 dark:text-gray-400
                            file:mr-4 file:py-2 file:px-4
                            file:rounded-md file:border-0
                            file:text-sm file:font-medium
                            file:bg-blue-50 file:text-blue-700
                            dark:file:bg-blue-900 dark:file:text-blue-200
                            hover:file:bg-blue-100 dark:hover:file:bg-blue-800"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, 'heroImageUrl')}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="transparency" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Transparency ({landingPageSettings?.appearance?.transparency || 100}%)
                    </label>
                    <input
                      type="range"
                      id="transparency"
                      name="transparency"
                      min="0"
                      max="100"
                      step="5"
                      className="mt-1 block w-full"
                      value={landingPageSettings?.appearance?.transparency || 100}
                      onChange={handleAppearanceChange}
                    />
                  </div>
                </div>
              </div>

              {/* Features Section */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                    Features
                  </h4>
                  <button
                    type="button"
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={addFeature}
                  >
                    Add Feature
                  </button>
                </div>
                
                <div className="space-y-4">
                  {(landingPageSettings.features || []).map((feature) => (
                    <div key={feature.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                      <div className="flex justify-between items-start mb-3">
                        <h5 className="text-md font-medium text-gray-900 dark:text-white">
                          Feature
                        </h5>
                        <button
                          type="button"
                          className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                          onClick={() => removeFeature(feature.id)}
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`feature-title-${feature.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Title
                          </label>
                          <input
                            type="text"
                            id={`feature-title-${feature.id}`}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={feature.title}
                            onChange={(e) => handleFeatureChange(feature.id, 'title', e.target.value)}
                          />
                        </div>
                        <div>
                          <label htmlFor={`feature-icon-${feature.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Icon Type
                          </label>
                          <select
                            id={`feature-icon-${feature.id}`}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={feature.iconType}
                            onChange={(e) => handleFeatureChange(feature.id, 'iconType', e.target.value)}
                          >
                            <option value="search">Search</option>
                            <option value="notification">Notification</option>
                            <option value="refresh">Refresh</option>
                            <option value="star">Star</option>
                            <option value="chart">Chart</option>
                            <option value="settings">Settings</option>
                            <option value="shield">Shield</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor={`feature-description-${feature.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Description
                          </label>
                          <textarea
                            id={`feature-description-${feature.id}`}
                            rows={2}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={feature.description}
                            onChange={(e) => handleFeatureChange(feature.id, 'description', e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Tab.Panel>

          {/* Pricing Page Settings */}
          <Tab.Panel className="p-4">
            <div className="space-y-6">
              {/* Pricing Tiers */}
              <div>
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Pricing Plans
                </h4>
                
                <div className="space-y-6">
                  {(pricingSettings.plans || []).map((plan) => (
                    <div key={plan.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                      <div className="mb-4">
                        <h5 className="text-md font-medium text-gray-900 dark:text-white">
                          {plan.name} Plan
                        </h5>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`plan-name-${plan.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Plan Name
                          </label>
                          <input
                            type="text"
                            id={`plan-name-${plan.id}`}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={plan.name}
                            onChange={(e) => handlePlanChange(plan.id, 'name', e.target.value)}
                          />
                        </div>
                        <div>
                          <label htmlFor={`plan-price-${plan.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Price (Monthly)
                          </label>
                          <input
                            type="text"
                            id={`plan-price-${plan.id}`}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={plan.price}
                            onChange={(e) => handlePlanChange(plan.id, 'price', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor={`plan-description-${plan.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Description
                          </label>
                          <textarea
                            id={`plan-description-${plan.id}`}
                            rows={2}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                            value={plan.description}
                            onChange={(e) => handlePlanChange(plan.id, 'description', e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <div className="flex items-center">
                            <input
                              id={`plan-featured-${plan.id}`}
                              name={`plan-featured-${plan.id}`}
                              type="checkbox"
                              checked={plan.featured}
                              onChange={(e) => handlePlanChange(plan.id, 'featured', e.target.checked)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <label htmlFor={`plan-featured-${plan.id}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                              Featured Plan (Highlighted)
                            </label>
                          </div>
                        </div>
                        
                        {/* Features */}
                        <div className="sm:col-span-2 mt-4">
                          <div className="flex justify-between items-center mb-2">
                            <h6 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Plan Features
                            </h6>
                            <button
                              type="button"
                              className="inline-flex items-center text-xs px-2.5 py-1.5 border border-transparent font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 dark:text-blue-200 dark:bg-blue-900 dark:hover:bg-blue-800"
                              onClick={() => addPlanFeature(plan.id)}
                            >
                              Add Feature
                            </button>
                          </div>
                          
                          <div className="space-y-2">
                            {(plan.features || []).map((feature, index) => (
                              <div key={index} className="flex items-center">
                                <input
                                  type="text"
                                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                  value={feature}
                                  onChange={(e) => handlePlanFeatureChange(plan.id, index, e.target.value)}
                                />
                                <button
                                  type="button"
                                  className="ml-2 text-gray-400 hover:text-red-600 dark:text-gray-500 dark:hover:text-red-400"
                                  onClick={() => removePlanFeature(plan.id, index)}
                                >
                                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                  </svg>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discount Settings */}
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Discount Settings
                </h4>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      id="enableAnnualDiscount"
                      name="enableAnnualDiscount"
                      type="checkbox"
                      checked={pricingSettings.discounts.enableAnnualDiscount}
                      onChange={handleDiscountChange}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="enableAnnualDiscount" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                      Enable Annual Discount
                    </label>
                  </div>
                  
                  {pricingSettings.discounts.enableAnnualDiscount && (
                    <div>
                      <label htmlFor="annualDiscountPercentage" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Annual Discount Percentage
                      </label>
                      <div className="mt-1 flex items-center">
                        <input
                          type="number"
                          id="annualDiscountPercentage"
                          name="annualDiscountPercentage"
                          min="0"
                          max="100"
                          className="block w-24 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                          value={pricingSettings.discounts.annualDiscountPercentage}
                          onChange={handleDiscountChange}
                        />
                        <span className="ml-2 text-gray-700 dark:text-gray-300">%</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Tab.Panel>

          {/* Preview */}
          <Tab.Panel className="p-4">
            <div className="space-y-6">
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Landing Page Preview
                </h4>
                <div className="border border-gray-300 dark:border-gray-600 rounded-md overflow-hidden">
                  <div className="p-6" style={{ backgroundColor: landingPageSettings.appearance.primaryColor, opacity: landingPageSettings.appearance.transparency / 100 }}>
                    <div className="text-white max-w-2xl">
                      <h2 className="text-2xl font-bold mb-3">{landingPageSettings.hero.title}</h2>
                      <p className="mb-4">{landingPageSettings.hero.description}</p>
                      <div className="flex space-x-3">
                        <button className="px-4 py-2 bg-white text-blue-600 rounded-md font-medium">
                          {landingPageSettings.hero.ctaButtonText}
                        </button>
                        <button className="px-4 py-2 border border-white text-white rounded-md font-medium">
                          {landingPageSettings.hero.secondaryButtonText}
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 bg-white dark:bg-gray-800">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                      Features
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {(landingPageSettings.features || []).map((feature) => (
                        <div key={feature.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                          <div className="text-blue-600 mb-2">
                            {/* Icon placeholder */}
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-xs">{feature.iconType.charAt(0).toUpperCase()}</span>
                            </div>
                          </div>
                          <h4 className="text-md font-medium text-gray-900 dark:text-white mb-1">
                            {feature.title}
                          </h4>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {feature.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
                <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Pricing Page Preview
                </h4>
                <div className="border border-gray-300 dark:border-gray-600 rounded-md overflow-hidden">
                  <div className="p-6 bg-blue-600 text-white text-center">
                    <h2 className="text-2xl font-bold mb-2">Pricing Plans</h2>
                    <p className="max-w-xl mx-auto">
                      Choose the perfect plan for your certificate management needs. No hidden fees.
                    </p>
                  </div>
                  
                  <div className="p-6 bg-white dark:bg-gray-800">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {(pricingSettings.plans || []).map((plan) => (
                        <div 
                          key={plan.id}
                          className={`
                            relative border rounded-lg p-4 flex flex-col
                            ${plan.featured ? 
                              'border-blue-600 ring-2 ring-blue-600 dark:border-blue-500 dark:ring-blue-500' : 
                              'border-gray-200 dark:border-gray-700'}
                          `}
                        >
                          {plan.featured && (
                            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 inline-block bg-blue-600 text-white px-3 py-1 text-xs font-semibold rounded-full">
                              Most popular
                            </div>
                          )}
                          
                          <div className="pt-2">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{plan.name}</h3>
                            <p className="mt-2 flex items-baseline text-gray-900 dark:text-white">
                              <span className="text-3xl font-bold">{plan.price}</span>
                              <span className="ml-1 text-sm">/month</span>
                            </p>
                            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{plan.description}</p>
                            
                            <ul className="mt-4 space-y-2">
                              {(plan.features || []).map((feature, index) => (
                                <li key={index} className="flex items-start">
                                  <svg className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                  <span className="text-sm text-gray-500 dark:text-gray-400">{feature}</span>
                                </li>
                              ))}
                            </ul>
                            
                            <button
                              className={`
                                mt-6 w-full py-2 px-4 rounded-md text-sm font-semibold
                                ${plan.featured ? 
                                  'bg-blue-600 text-white hover:bg-blue-700' : 
                                  'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-200'}
                              `}
                            >
                              Get started
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {pricingSettings.discounts.enableAnnualDiscount && (
                      <div className="text-center mt-6 text-sm text-gray-600 dark:text-gray-400">
                        Save {pricingSettings.discounts.annualDiscountPercentage}% with annual billing!
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Tab.Panel>
        </Tab.Panels>
      </Tab.Group>

      {/* Save Button */}
      <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700 text-right sm:px-6 border-t border-gray-200 dark:border-gray-600">
        <button
          type="button"
          className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          onClick={handleSave}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
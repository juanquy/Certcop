'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';

// Default settings to use immediately while loading
const defaultSettings = {
  hero: {
    title: 'Never Miss a Certificate Expiration Again',
    description: 'CertCop helps system administrators discover, monitor, and manage SSL/TLS certificates across all your servers - local and remote.',
    ctaButtonText: 'Get Started',
    secondaryButtonText: 'View Plans',
  },
  appearance: {
    primaryColor: '#2563eb',
    secondaryColor: '#1e40af',
    accentColor: '#ffffff',
    backgroundColor: '#f3f4f6',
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

export default function LandingPageContent() {
  const [settings, setSettings] = useState(defaultSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [cacheBuster, setCacheBuster] = useState(Date.now()); // Add cache buster timestamp
  
  // Setup automatic refresh interval
  useEffect(() => {
    // Set up interval to refresh the cache buster every 5 seconds
    const interval = setInterval(() => {
      const newTimestamp = Date.now();
      setCacheBuster(newTimestamp);
    }, 5000);
    
    // Clean up interval on component unmount
    return () => clearInterval(interval);
  }, []);
  
  // Fetch settings whenever cacheBuster changes
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoading(true);
        console.log(`Fetching settings with cache buster: ${cacheBuster}`);
        
        // Add cache busting parameter with both timestamp and random value
        const randomValue = Math.random().toString(36).substring(2, 15);
        
        // Use extreme cache busting for the API request
        const response = await fetch(`/api/settings/website/public?t=${cacheBuster}&r=${randomValue}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
            'X-Requested-With': `${cacheBuster}-${randomValue}`
          }
        });
        
        if (!response.ok) {
          console.error('Error fetching settings:', response.statusText);
          setIsLoading(false);
          return; // Keep using default settings
        }
        
        const data = await response.json();
        
        if (data.landingPage) {
          // Process image URLs with strong cache busting
          if (data.landingPage.appearance?.logoUrl) {
            // Remove any existing query parameters
            const baseUrl = data.landingPage.appearance.logoUrl.split('?')[0];
            // Add timestamp with random value for extreme cache busting
            data.landingPage.appearance.logoUrl = `${baseUrl}?t=${cacheBuster}&r=${randomValue}`;
            
            console.log('Updated logo URL with cache busting:', data.landingPage.appearance.logoUrl);
          }
          
          if (data.landingPage.appearance?.heroImageUrl) {
            // Remove any existing query parameters
            const baseUrl = data.landingPage.appearance.heroImageUrl.split('?')[0];
            // Add timestamp with random value for extreme cache busting
            data.landingPage.appearance.heroImageUrl = `${baseUrl}?t=${cacheBuster}&r=${randomValue}`;
            
            console.log('Updated hero image URL with cache busting:', data.landingPage.appearance.heroImageUrl);
          }
          
          // Update state with new settings
          setSettings(data.landingPage);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading settings:', error);
        setIsLoading(false);
      }
    };
    
    fetchSettings();
  }, [cacheBuster]);
  
  return (
    <main className="flex min-h-screen flex-col">
      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                {settings?.appearance?.logoUrl ? (
                  <img 
                    src={`${settings.appearance.logoUrl}&forcereload=${cacheBuster}`}
                    alt="CertCop"
                    key={`logo-${cacheBuster}`} // Force React to recreate the element
                    style={{
                      maxHeight: '40px',
                      maxWidth: '160px',
                      objectFit: 'contain'
                    }}
                    loading="eager" // Force immediate loading
                    onLoad={(e) => {
                      console.log('Logo image loaded successfully:', e.currentTarget.src);
                    }}
                    onError={(e) => {
                      console.error('Error loading logo image:', e);
                      e.currentTarget.src = `/placeholder.png?t=${cacheBuster}`; // Fallback with cache buster
                    }}
                  />
                ) : (
                  <span className="text-xl font-bold text-blue-600">CertCop</span>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link 
                href="/auth/login" 
                className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium"
              >
                Login
              </Link>
              <Link 
                href="/auth/register" 
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section 
        className="text-white py-20"
        style={{ 
          backgroundColor: settings?.appearance?.primaryColor || '#2563eb',
          opacity: settings?.appearance?.transparency ? settings.appearance.transparency / 100 : 1 
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-4xl font-bold mb-6">
                {settings?.hero?.title || 'Never Miss a Certificate Expiration Again'}
              </h1>
              <p className="text-xl mb-8">
                {settings?.hero?.description || 'CertCop helps system administrators discover, monitor, and manage SSL/TLS certificates across all your servers - local and remote.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link 
                  href="/auth/register" 
                  className="bg-white text-blue-600 px-6 py-3 rounded-md font-medium text-center hover:bg-gray-100 transition-colors"
                  style={{ color: settings?.appearance?.primaryColor || '#2563eb' }}
                >
                  {settings?.hero?.ctaButtonText || 'Get Started'}
                </Link>
                <Link 
                  href="/pricing#plans" 
                  className="border border-white text-white px-6 py-3 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
                >
                  {settings?.hero?.secondaryButtonText || 'View Plans'}
                </Link>
                <a 
                  href="#features" 
                  className="border border-white text-white px-6 py-3 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
                >
                  Learn More
                </a>
              </div>
            </div>
            <div className="hidden md:block">
              {/* Dashboard Preview Image */}
              <div 
                className="rounded-lg shadow-lg p-8 text-center h-80 flex items-center justify-center"
                style={{ backgroundColor: settings?.appearance?.secondaryColor || '#1e40af' }}
              >
                {settings?.appearance?.heroImageUrl ? (
                  <img 
                    src={`${settings.appearance.heroImageUrl}&forcereload=${cacheBuster}`}
                    alt="CertCop Dashboard" 
                    key={`hero-${cacheBuster}`} // Force React to recreate the element
                    style={{
                      maxWidth: '600px',
                      maxHeight: '400px',
                      objectFit: 'contain'
                    }}
                    loading="eager" // Force immediate loading
                    onLoad={(e) => {
                      console.log('Hero image loaded successfully:', e.currentTarget.src);
                    }}
                    onError={(e) => {
                      console.error('Error loading hero image:', e);
                      e.currentTarget.src = `/placeholder.png?t=${cacheBuster}`; // Fallback to placeholder
                    }}
                  />
                ) : (
                  <span className="text-2xl">Dashboard Preview</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Certificate Monitoring for System Administrators
            </h2>
            <p className="text-xl text-gray-700 dark:text-gray-400">
              CertCop provides comprehensive tools to manage your entire certificate infrastructure
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Features from settings if available, otherwise use defaults */}
            {(settings?.features || [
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
            ]).map(feature => (
              <div key={feature.id} className="feature-card rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow bg-blue-600 dark:bg-blue-800">
                <div className="text-white mb-4">
                  {feature.iconType === 'search' && (
                    <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path d="M9 9a2 2 0 114 0 2 2 0 01-4 0z" />
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a4 4 0 00-3.446 6.032l-2.261 2.26a1 1 0 101.414 1.415l2.261-2.261A4 4 0 1011 5z" clipRule="evenodd" />
                    </svg>
                  )}
                  {feature.iconType === 'notification' && (
                    <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                    </svg>
                  )}
                  {feature.iconType === 'refresh' && (
                    <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">{feature.title}</h3>
                <p className="mb-4 text-white">
                  {feature.description}
                </p>
                <ul className="space-y-2">
                  <li className="flex items-center">
                    <svg className="w-5 h-5 text-white mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-white">Multi-server scanning</span>
                  </li>
                  <li className="flex items-center">
                    <svg className="w-5 h-5 text-white mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-white">Automated discovery</span>
                  </li>
                  <li className="flex items-center">
                    <svg className="w-5 h-5 text-white mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    <span className="text-white">Comprehensive certificate details</span>
                  </li>
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to secure your infrastructure?</h2>
          <p className="text-xl mb-8">Start managing your certificates effectively today.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/auth/register" 
              className="bg-white text-blue-600 px-6 py-3 rounded-md font-medium text-center hover:bg-gray-100 transition-colors"
            >
              Sign Up For Free
            </Link>
            <Link 
              href="/contact" 
              className="border border-white text-white px-6 py-3 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-bold text-white mb-4">CertCop</h3>
              <p className="text-gray-300">
                The comprehensive SSL/TLS certificate monitoring solution for system administrators.
              </p>
              <p className="text-gray-300 mt-4">© {new Date().getFullYear()} CertCop. All rights reserved.</p>
            </div>
            
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Product</h3>
              <ul className="space-y-2">
                <li><a href="#features" className="text-gray-300 hover:text-white">Features</a></li>
                <li><Link href="/pricing#plans" className="text-gray-300 hover:text-white">Pricing</Link></li>
                <li><Link href="/about" className="text-gray-300 hover:text-white">Security</Link></li>
                <li><Link href="/about" className="text-gray-300 hover:text-white">Roadmap</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Company</h3>
              <ul className="space-y-2">
                <li><Link href="/about" className="text-gray-300 hover:text-white">About Us</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Careers</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Blog</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Contact</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-bold text-white mb-4">Resources</h3>
              <ul className="space-y-2">
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Documentation</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Support</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">API</Link></li>
                <li><Link href="/contact" className="text-gray-300 hover:text-white">Status</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
'use client';

// Adding the 'use client' directive at the top tells Next.js this is a client component
// This prevents server-side rendering errors when using window object

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface AppSettings {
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

export default function LandingPageContent() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        // Use the public endpoint for website settings
        const response = await fetch('/api/settings/website/public');
        const data = await response.json();
        
        if (data && data.landingPage) {
          setSettings(data.landingPage);
          console.log("Fetched settings with images:", 
            data.landingPage.appearance?.heroImageUrl, 
            data.landingPage.appearance?.logoUrl);
        }
      } catch (error) {
        console.error('Error loading website settings:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSettings();
  }, []);

  // Handle post-logout image refreshing and cache clearing
  useEffect(() => {
    // Check if we just logged out recently (within last 2 seconds)
    const checkForRecentLogout = () => {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const logoutTime = localStorage.getItem('certcop_logout_time');
          if (logoutTime) {
            const logoutTimestamp = parseInt(logoutTime);
            const now = Date.now();
            const timeSinceLogout = now - logoutTimestamp;
            
            // If we've logged out within the last 2 seconds, clear the flag but don't reload
            if (timeSinceLogout < 2000) {
              console.log('[LandingPage] Recent logout detected, refreshing images without page reload');
              
              try {
                // Clear the flag
                localStorage.removeItem('certcop_logout_time');
              } catch (storageError) {
                console.error('[LandingPage] Error clearing logout flag:', storageError);
              }
              
              // Try to use the global image cache clearing function
              try {
                if (typeof window.clearCertCopImageCache === 'function') {
                  console.log('[LandingPage] Using global cache clearing function');
                  window.clearCertCopImageCache();
                } else if (typeof window.clearImageCacheViaSW === 'function') {
                  console.log('[LandingPage] Using service worker cache clearing function');
                  window.clearImageCacheViaSW();
                } else {
                  // Fallback to direct cache clearing
                  console.log('[LandingPage] No global cache functions found, using fallback');
                  
                  // Force browser cache clearing for images
                  try {
                    if ('caches' in window) {
                      caches.keys().then(names => {
                        for (let name of names) {
                          if (name.includes('image') || name.includes('certcop')) {
                            console.log(`[LandingPage] Deleting cache: ${name}`);
                            caches.delete(name).catch(err => 
                              console.log(`[LandingPage] Error deleting cache ${name}:`, err)
                            );
                          }
                        }
                      }).catch(err => 
                        console.log('[LandingPage] Error getting cache keys:', err)
                      );
                    }
                  } catch (cacheError) {
                    console.error('[LandingPage] Error accessing cache API:', cacheError);
                  }
                  
                  // Refresh images directly
                  try {
                    document.querySelectorAll('img').forEach(img => {
                      try {
                        const src = img.getAttribute('src');
                        if (src) {
                          const baseUrl = src.split('?')[0];
                          const newSrc = `${baseUrl}?t=${Date.now()}&fresh=true`;
                          img.setAttribute('src', newSrc);
                        }
                      } catch (imgError) {
                        console.error('[LandingPage] Error refreshing image:', imgError);
                      }
                    });
                  } catch (domError) {
                    console.error('[LandingPage] Error accessing DOM for images:', domError);
                  }
                }
              } catch (clearError) {
                console.error('[LandingPage] Error clearing image cache:', clearError);
              }
            }
          }
        }
      } catch (error) {
        console.error('[LandingPage] Error in logout detection:', error);
      }
    };
    
    // Note: Script loading is now handled by the parent component using Next.js Script
    
    // Check for recent logout on mount
    checkForRecentLogout();
    
    // Set up visibility change handler
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkForRecentLogout();
        
        // Try to clear image cache when page becomes visible
        try {
          if (typeof window.clearCertCopImageCache === 'function') {
            window.clearCertCopImageCache();
          } else if (typeof window.clearImageCacheViaSW === 'function') {
            window.clearImageCacheViaSW();
          }
        } catch (error) {
          console.error('[LandingPage] Error clearing cache on visibility change:', error);
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Clean up on unmount
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);
  
  // Use multiple cache-busting techniques with content hash for optimal image loading
  const timestamp = Date.now();
  const randomValue = Math.random().toString(36).substring(2, 10);
  
  // Use content hash if available, fall back to timestamp and random value
  const dashboardImage = settings?.appearance?.heroImageUrl 
    ? (settings.appearance.heroImageUrl_hash
        ? `${settings.appearance.heroImageUrl}?v=${settings.appearance.heroImageUrl_hash}` 
        : `${settings.appearance.heroImageUrl}?t=${timestamp}&r=${randomValue}`)
    : '/images/dashboard.png';

  // Create a separate component to handle script loading
  const ScriptLoader = () => {
    useEffect(() => {
      // Function to load the scripts dynamically
      const loadScripts = () => {
        try {
          // Load register-sw.js
          const registerSW = document.createElement('script');
          registerSW.src = `/register-sw.js?t=${Date.now()}`;
          registerSW.defer = true;
          registerSW.setAttribute('data-type', 'service-worker-loader');
          document.head.appendChild(registerSW);
          
          // Load clear-image-cache.js
          const clearCache = document.createElement('script');
          clearCache.src = `/clear-image-cache.js?t=${Date.now()}`;
          clearCache.defer = true;
          clearCache.setAttribute('data-type', 'cache-clearer');
          document.head.appendChild(clearCache);
          
          console.log('[ScriptLoader] Scripts loaded successfully');
        } catch (error) {
          console.error('[ScriptLoader] Error loading scripts:', error);
        }
      };
      
      // Load scripts with a slight delay
      const timer = setTimeout(loadScripts, 200);
      
      return () => clearTimeout(timer);
    }, []);
    
    return null;
  };

  return (
    <main className="flex min-h-screen flex-col">
      {/* Scripts loader component */}
      <ScriptLoader />
      
      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <img 
                  src={settings?.appearance?.logoUrl 
                    ? (settings.appearance.logoUrl_hash
                        ? `${settings.appearance.logoUrl}?v=${settings.appearance.logoUrl_hash}` 
                        : `${settings.appearance.logoUrl}?t=${timestamp}&r=${randomValue}`)
                    : "/images/ssl-certificate.png"} 
                  alt="CertCop" 
                  className="h-10 w-auto"
                  onError={(e) => {
                    console.error('Error loading logo image:', e);
                    e.currentTarget.src = '/images/ssl-certificate.png';
                  }}
                  loading="eager"
                  crossOrigin="anonymous"
                  importance="high"
                />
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
      <section className="text-white py-16 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                {settings?.hero?.title || "Never Miss a Certificate Expiration Again"}
              </h1>
              <p className="text-lg md:text-xl mb-6">
                {settings?.hero?.description || "CertCop helps system administrators discover, monitor, and manage SSL/TLS certificates across all your servers - local and remote."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link 
                  href="/auth/register" 
                  className="bg-white text-blue-600 px-5 py-2 rounded-md font-medium text-center hover:bg-gray-100 transition-colors"
                >
                  {settings?.hero?.ctaButtonText || "Get Started"}
                </Link>
                <Link 
                  href="/pricing#plans" 
                  className="border border-white text-white px-5 py-2 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
                >
                  {settings?.hero?.secondaryButtonText || "View Plans"}
                </Link>
                <a 
                  href="#features" 
                  className="border border-white text-white px-5 py-2 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
                >
                  Learn More
                </a>
              </div>
            </div>
            <div className="hidden md:block">
              {/* Dashboard Preview Image */}
              <div className="rounded-lg shadow-lg bg-blue-800 p-2 flex items-center justify-center h-80">
                <img 
                  src={dashboardImage}
                  alt="CertCop Dashboard" 
                  className="w-full h-full object-contain rounded shadow"
                  style={{ maxHeight: "290px" }}
                  loading="eager"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    console.error('Error loading hero image:', e);
                    // Fallback to default image
                    e.currentTarget.src = '/images/dashboard.png';
                  }}
                />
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
            {/* Feature 1 */}
            <div className="feature-card rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow bg-blue-600 dark:bg-blue-800">
              <div className="text-white mb-4">
                <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 9a2 2 0 114 0 2 2 0 01-4 0z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a4 4 0 00-3.446 6.032l-2.261 2.26a1 1 0 101.414 1.415l2.261-2.261A4 4 0 1011 5z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2 text-white">Certificate Discovery</h3>
              <p className="mb-4 text-white">
                Automatically scan your servers to find and catalog all SSL/TLS certificates.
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

            {/* Feature 2 */}
            <div className="feature-card rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow bg-blue-600 dark:bg-blue-800">
              <div className="text-white mb-4">
                <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2 text-white">Expiration Monitoring</h3>
              <p className="mb-4 text-white">
                Get notified before certificates expire to prevent service outages.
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

            {/* Feature 3 */}
            <div className="feature-card rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow bg-blue-600 dark:bg-blue-800">
              <div className="text-white mb-4">
                <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                  <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2 text-white">Lifecycle Management</h3>
              <p className="mb-4 text-white">
                Manage the entire certificate lifecycle from issuance to renewal.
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
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { signOut, useSession } from 'next-auth/react';
import ThemeToggle from './ThemeToggle';
import { usePathname } from 'next/navigation';

interface DashboardLayoutProps {
  children: React.ReactNode;
  userName: string;
  userId?: string;
  userRole?: string;
}

export default function DashboardLayout({ children, userName }: DashboardLayoutProps) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userPlan, setUserPlan] = useState<string>('free');
  const [userRoleState, setUserRoleState] = useState<string>('user');
  const pathname = usePathname();
  
  // Use the session directly in the component
  const { data: session } = useSession();

  // Fetch user plan and track page visit
  useEffect(() => {
    async function fetchUserPlan() {
      try {
        const response = await fetch('/api/users/plan');
        if (response.ok) {
          const data = await response.json();
          setUserPlan(data.plan || 'free');
          setUserRoleState(data.role || 'user');
        }
      } catch (error) {
        console.error('Error fetching user plan:', error);
      }
    }
    
    // Track page visit
    async function trackPageVisit() {
      try {
        // Skip tracking for API routes and static assets
        if (pathname && 
            !pathname.startsWith('/api/') && 
            !pathname.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico|js|css)($|\?)/)) {
          
          // Create or get session ID from localStorage
          let sessionId = '';
          if (typeof window !== 'undefined') {
            sessionId = localStorage.getItem('certcop_session_id') || '';
            if (!sessionId) {
              sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
              localStorage.setItem('certcop_session_id', sessionId);
            }
          }
          
          // Send visit data to API
          await fetch('/api/statistics/visitors/test-visit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              path: pathname,
              sessionId,
              timestamp: new Date().toISOString()
            }),
          });
        }
      } catch (error) {
        // Don't block rendering if tracking fails
        console.error('Error tracking page visit:', error);
      }
    }
    
    // Update userRoleState from session if available
    if (session?.user?.role) {
      setUserRoleState(session.user.role);
    }
    
    fetchUserPlan();
    trackPageVisit();
  }, [pathname, session]);

  // Toggle user menu dropdown
  const toggleUserMenu = () => {
    setUserMenuOpen(!userMenuOpen);
  };

  // Close dropdown when clicking outside
  const closeUserMenu = () => {
    setUserMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      {/* Top Navigation */}
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Link href="/dashboard" className="text-xl font-bold text-blue-600">
                  CertCop
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Support Button */}
              <a 
                href="https://github.com/juanquy/Certcop/issues" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6" />
                </svg>
                Support
              </a>

              {/* Theme Toggle */}
              <ThemeToggle />
              
              {/* Upgrade Plan Button - Only show for regular users not on enterprise plan */}
              {userRoleState === 'user' && userPlan !== 'enterprise' && (
                <Link 
                  href="/pricing" 
                  className="inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md bg-green-600 text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
                >
                  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                  Upgrade Plan
                </Link>
              )}
              <div className="ml-3 relative">
                <div>
                  <button
                    type="button"
                    className="flex text-sm rounded-full focus:outline-none"
                    id="user-menu-button"
                    aria-expanded={userMenuOpen}
                    aria-haspopup="true"
                    onClick={toggleUserMenu}
                  >
                    <span className="sr-only">Open user menu</span>
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-700 dark:text-gray-300">{userName}</span>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>
                </div>
                
                {/* User dropdown menu */}
                {userMenuOpen && (
                  <>
                    {/* Overlay to detect clicks outside */}
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={closeUserMenu}
                      aria-hidden="true"
                    ></div>
                    
                    {/* Dropdown menu */}
                    <div 
                      className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white dark:bg-gray-700 ring-1 ring-black ring-opacity-5 z-20"
                      role="menu" 
                      aria-orientation="vertical" 
                      aria-labelledby="user-menu-button"
                    >
                      <Link 
                        href="/settings/account" 
                        className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                        role="menuitem"
                      >
                        Account Settings
                      </Link>
                      <a
                        href="/auth/login"
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                        role="menuitem"
                        onClick={(e) => {
                          e.preventDefault();
                          
                          // First clear client-side image cache and set logout flag
                          if (typeof window !== 'undefined') {
                            // Set a flag in localStorage that we're logging out
                            localStorage.setItem('certcop_logout_time', Date.now().toString());
                            sessionStorage.setItem('certcop_logging_out', 'true');
                            
                            // Force cache clearing
                            if ('caches' in window) {
                              caches.keys().then(cacheNames => {
                                for (let name of cacheNames) {
                                  console.log(`[Dashboard] Clearing cache: ${name}`);
                                  caches.delete(name);
                                }
                              });
                            }
                            
                            // If we have a service worker, tell it to clear the image cache
                            try {
                              if (typeof window.clearImageCacheViaSW === 'function') {
                                try {
                                  window.clearImageCacheViaSW();
                                } catch (innerError) {
                                  console.log('[DashboardLayout] Error in clearImageCacheViaSW function:', innerError);
                                }
                              }
                            } catch (error) {
                              console.log('[DashboardLayout] Error accessing service worker functions:', error);
                            }
                              
                            // Always do basic cache clearing regardless of service worker status
                            try {
                              if ('caches' in window) {
                                caches.keys().then(cacheNames => {
                                  for (let name of cacheNames) {
                                    console.log(`[DashboardLayout] Clearing cache: ${name}`);
                                    caches.delete(name).catch(err => 
                                      console.log(`[DashboardLayout] Error deleting cache ${name}:`, err)
                                    );
                                  }
                                }).catch(err => 
                                  console.log('[DashboardLayout] Error getting cache keys:', err)
                                );
                              }
                            } catch (cacheError) {
                              console.log('[DashboardLayout] Error accessing cache API:', cacheError);
                            }
                            
                            // Dispatch an event for any listener
                            window.postMessage(
                              { action: 'userLogout', timestamp: Date.now() },
                              window.location.origin
                            );
                          }
                          
                          // Wait a short time to make sure cache clearing is initiated
                          setTimeout(() => {
                            // Use NextAuth's signOut
                            signOut({ callbackUrl: '/' });
                          }, 300);
                        }}
                      >
                        Sign out
                      </a>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar Navigation */}
        <div className="w-64 bg-white dark:bg-gray-800 shadow-md h-screen">
          <div className="py-4 px-4">
            <ul className="space-y-2">
              <li>
                <Link
                  href="/dashboard"
                  className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/certificates"
                  className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Certificates
                </Link>
              </li>
              <li>
                <Link
                  href="/agents"
                  className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                  Agents
                </Link>
              </li>
              <li>
                <Link
                  href="/agents/releases"
                  className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md ml-6"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Agent Releases
                </Link>
              </li>
              {/* Settings section with submenu for admins/superadmins */}
              <li>
                <div className="mb-2">
                  <Link
                    href={userRoleState === 'superadmin' || userRoleState === 'admin' ? "/settings" : "/settings/account"}
                    className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                  >
                    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Settings
                  </Link>
                </div>
                
                {/* Show submenu for admins and superadmins */}
                {(userRoleState === 'admin' || userRoleState === 'superadmin') && (
                  <ul className="pl-8 space-y-2">
                    <li>
                      <Link
                        href="/users"
                        className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-sm"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                        Users
                      </Link>
                    </li>
                    
                    <li>
                      <Link
                        href="/settings"
                        className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-sm"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        System Settings
                      </Link>
                    </li>
                    
                    {/* SuperAdmin Dashboard - only visible to superadmins */}
                    {userRoleState === 'superadmin' && (
                      <li>
                        <Link
                          href="/superadmin/dashboard"
                          className="flex items-center p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-sm"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          SuperAdmin Dashboard
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </li>
            </ul>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
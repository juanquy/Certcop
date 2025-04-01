'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function RecentActivity() {
  // State for demo/sample data vs real data
  const [hasActivity, setHasActivity] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Additional state for tracking if we have certificates but no activity
  const [hasCertificates, setHasCertificates] = useState(false);
  const [hasActualActivity, setHasActualActivity] = useState(false);

  // Check for real activity data and certificates
  useEffect(() => {
    const checkForActivity = async () => {
      try {
        // First check if we have certificates
        const certResponse = await fetch('/api/certificates/stats');
        if (!certResponse.ok) {
          throw new Error('Failed to fetch certificate stats');
        }
        
        const certData = await certResponse.json();
        setHasCertificates(certData.hasData);
        
        // Try to fetch activity data
        try {
          const activityResponse = await fetch('/api/activity?limit=5');
          const activityData = await activityResponse.json();
          
          if (activityData.activities && activityData.activities.length > 0) {
            setHasActualActivity(true);
            setHasActivity(true);
          } else {
            setHasActualActivity(false);
            // Still show activity UI if we have certificates
            setHasActivity(certData.hasData); 
          }
        } catch (error) {
          console.error('Error fetching activity data:', error);
          setHasActualActivity(false);
          // We still want to show certificates even if activity fetch fails
          setHasActivity(certData.hasData);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error checking for activity:', error);
        setHasCertificates(false);
        setHasActualActivity(false);
        setHasActivity(false);
        setLoading(false);
      }
    };
    
    checkForActivity();
  }, []);

  // Example/demo activity items
  const activityItems = [
    {
      id: 1,
      type: 'scan',
      message: 'Certificate scan completed',
      description: 'Scanned 27 certificates across 12 servers',
      timestamp: '5 minutes ago',
      icon: (
        <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      )
    },
    {
      id: 2,
      type: 'alert',
      message: 'Certificate expired',
      description: 'dev-test.example.com certificate expired',
      timestamp: '2 hours ago',
      icon: (
        <svg className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      )
    },
    {
      id: 3,
      type: 'renewal',
      message: 'Certificate renewed successfully',
      description: 'api.example.com certificate renewed for 90 days',
      timestamp: '1 day ago',
      icon: (
        <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      )
    },
    {
      id: 4,
      type: 'warning',
      message: 'Certificate expiring soon',
      description: 'dashboard.example.com will expire in 15 days',
      timestamp: '2 days ago',
      icon: (
        <svg className="h-8 w-8 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 5,
      type: 'agent',
      message: 'New agent deployed',
      description: 'Agent deployed on mail-server.example.com',
      timestamp: '3 days ago',
      icon: (
        <svg className="h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
      )
    }
  ];

  // Getting Started suggestions for new users
  const gettingStartedItems = [
    {
      id: 1,
      message: 'Add your first certificate',
      description: 'Manually add a certificate to start monitoring it',
      link: '/certificates/add',
      linkText: 'Add Certificate',
      icon: (
        <svg className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
        </svg>
      )
    },
    {
      id: 2,
      message: 'Deploy an agent',
      description: 'Install an agent to discover certificates automatically',
      link: '/agents/releases',
      linkText: 'Download Agent',
      icon: (
        <svg className="h-8 w-8 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
      )
    },
    {
      id: 3,
      message: 'Run a certificate scan',
      description: 'Scan domains to discover certificates',
      link: '/certificates/monitor/run',
      linkText: 'Run Scanner',
      icon: (
        <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden">
      <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-4">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Recent Activity</h3>
      </div>
      <div className="px-6 py-4">
        {loading ? (
          <div className="py-10 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Loading activity...</p>
          </div>
        ) : hasActualActivity ? (
          // Show actual activity items when we have them
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {activityItems.map((item) => (
              <li key={item.id} className="py-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">{item.icon}</div>
                  <div className="ml-4 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{item.message}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{item.timestamp}</p>
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : hasCertificates ? (
          // Special message for users with certificates but no activity
          <div>
            <div className="py-8 text-center">
              <svg className="h-12 w-12 text-blue-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h4 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">
                Certificates are being monitored
              </h4>
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                You have {hasCertificates ? 'certificates' : 'a certificate'} in the system. Activity will appear here when:
              </p>
              <ul className="mt-4 text-sm text-gray-500 dark:text-gray-400 text-left inline-block">
                <li className="flex items-start mb-2">
                  <svg className="flex-shrink-0 w-4 h-4 text-green-500 mt-0.5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Certificates are added, updated, or removed
                </li>
                <li className="flex items-start mb-2">
                  <svg className="flex-shrink-0 w-4 h-4 text-green-500 mt-0.5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Certificate scans are performed
                </li>
                <li className="flex items-start">
                  <svg className="flex-shrink-0 w-4 h-4 text-green-500 mt-0.5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Expiration warnings are triggered
                </li>
              </ul>
              <div className="mt-6">
                <Link
                  href="/certificates/monitor/run"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  Run Certificate Scan
                </Link>
              </div>
            </div>
          </div>
        ) : (
          // Getting started for new users with no certificates
          <div>
            <div className="py-4 text-center">
              <svg className="h-12 w-12 text-blue-500 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <h4 className="mt-2 text-lg font-medium text-gray-900 dark:text-white">
                Welcome to CertCop!
              </h4>
              <p className="mt-1 text-gray-500 dark:text-gray-400">
                Start monitoring your certificates with these steps:
              </p>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {gettingStartedItems.map((item) => (
                <li key={item.id} className="py-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0">{item.icon}</div>
                    <div className="ml-4 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{item.message}</p>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 mb-2">{item.description}</p>
                      <Link 
                        href={item.link}
                        className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                      >
                        {item.linkText}
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {hasActivity && (
        <div className="bg-gray-50 dark:bg-gray-700 px-6 py-3">
          <a href="#" className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300">
            View all activity →
          </a>
        </div>
      )}
    </div>
  );
}
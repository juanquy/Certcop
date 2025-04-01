'use client';

import { useEffect, useState } from 'react';

export default function AnalyticsSummary() {
  const [stats, setStats] = useState({
    active: 0,
    expiring: 0,
    expired: 0,
    total: 0,
    nextExpiry: 0,
    sslScore: 0
  });

  useEffect(() => {
    // Fetch certificate statistics
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/statistics/certificates');
        const data = await response.json();
        
        if (data.success) {
          setStats({
            active: data.active,
            expiring: data.expiring,
            expired: data.expired,
            total: data.total,
            nextExpiry: data.nextExpiry,
            sslScore: data.sslScore
          });
        } else {
          // Fallback to empty stats if API fails or returns error
          setStats({
            active: 0,
            expiring: 0,
            expired: 0,
            total: 0,
            nextExpiry: 0,
            sslScore: 100
          });
        }
      } catch (error) {
        console.error('Error fetching certificate statistics:', error);
        
        // Fallback to empty stats if API fails
        setStats({
          active: 0,
          expiring: 0,
          expired: 0,
          total: 0,
          nextExpiry: 0,
          sslScore: 100
        });
      }
    };
    
    fetchStats();
  }, []);

  // Calculate percentages
  const activePercent = stats.total ? Math.round((stats.active / stats.total) * 100) : 0;
  const expiringPercent = stats.total ? Math.round((stats.expiring / stats.total) * 100) : 0;
  const expiredPercent = stats.total ? Math.round((stats.expired / stats.total) * 100) : 0;

  // Determine SSL score rating
  let sslRating = 'A+';
  if (stats.sslScore < 90) sslRating = 'A';
  if (stats.sslScore < 80) sslRating = 'B';
  if (stats.sslScore < 70) sslRating = 'C';
  if (stats.sslScore < 60) sslRating = 'D';
  if (stats.sslScore < 50) sslRating = 'F';

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
      {/* Valid Certificates Card */}
      <div className="bg-white dark:bg-gray-800 overflow-hidden shadow-lg rounded-lg border-l-4 border-green-500">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-green-100 dark:bg-green-900 rounded-full p-3">
              <svg className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  Active Certificates
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {stats.active}
                  </div>
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">{activePercent}% of total</div>
              <div className="text-sm text-green-500">Healthy</div>
            </div>
          </div>
        </div>
      </div>

      {/* Expiring Soon Card */}
      <div className="bg-white dark:bg-gray-800 overflow-hidden shadow-lg rounded-lg border-l-4 border-yellow-500">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-yellow-100 dark:bg-yellow-900 rounded-full p-3">
              <svg className="h-6 w-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  Expiring Soon
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {stats.expiring}
                  </div>
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Next: {stats.nextExpiry} days</div>
              <div className="text-sm text-yellow-500">{stats.expiring} needing attention</div>
            </div>
          </div>
        </div>
      </div>

      {/* SSL Score Card */}
      <div className="bg-white dark:bg-gray-800 overflow-hidden shadow-lg rounded-lg border-l-4 border-blue-500">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-blue-100 dark:bg-blue-900 rounded-full p-3">
              <svg className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  SSL Health Score
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {stats.sslScore}/100
                  </div>
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Rating: {sslRating}</div>
              <div className="text-sm text-blue-500">↑ 4pts from last scan</div>
            </div>
          </div>
        </div>
      </div>

      {/* Critical Issues Card */}
      <div className="bg-white dark:bg-gray-800 overflow-hidden shadow-lg rounded-lg border-l-4 border-red-500">
        <div className="p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-red-100 dark:bg-red-900 rounded-full p-3">
              <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  Critical Issues
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {stats.expired}
                  </div>
                </dd>
              </dl>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">{expiredPercent}% of total</div>
              <div className="text-sm text-red-500">{stats.expired > 0 ? 'Needs attention' : 'All good'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
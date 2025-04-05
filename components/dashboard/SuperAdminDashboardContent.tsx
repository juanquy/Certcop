'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import VisitorChart from './VisitorChart';

interface OnlineUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  lastLoginAt: string;
}

interface LatestUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  plan: string;
  createdAt: string;
}

interface Transaction {
  id: string;
  amount: number;
  currency: string;
  timestamp: string;
}

interface SuperAdminStats {
  onlineUsers: {
    count: number;
    users: OnlineUser[];
  };
  latestUsers: LatestUser[];
  paymentStats: {
    dailyIncome: number;
    currency: string;
    transactions: Transaction[];
  };
  userStats: {
    totalUsers: number;
    usersByPlan: { _id: string; count: number }[];
  };
}

export default function SuperAdminDashboardContent() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SuperAdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSuperAdminStats = async () => {
      try {
        setLoading(true);
        // Add cache busting parameter to prevent browser caching
        const timestamp = new Date().getTime();
        const response = await fetch(`/api/statistics/superadmin?t=${timestamp}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Accept': 'application/json'
          }
        });
        
        try {
          if (!response.ok) {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
              const errorData = await response.json();
              throw new Error(`Failed to fetch superadmin statistics: ${errorData.error || response.status}`);
            } else {
              throw new Error(`Failed to fetch superadmin statistics: ${response.status}`);
            }
          }
          
          const contentType = response.headers.get('content-type');
          if (!contentType || !contentType.includes('application/json')) {
            console.error('Invalid content type received:', contentType);
            throw new Error('Server returned invalid content type');
          }
          
          const data = await response.json();
          
          if (data.success && data.statistics) {
            console.log('Received superadmin stats:', data.statistics);
            setStats(data.statistics);
          } else {
            throw new Error('Invalid response format');
          }
        } catch (parseError) {
          console.error('Error parsing response:', parseError);
          throw new Error(`Failed to parse response: ${parseError.message}`);
        }
      } catch (err: any) {
        console.error('Error fetching superadmin statistics:', err);
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    
    // Initial fetch
    fetchSuperAdminStats();
    
    // Setup auto-refresh interval (every 30 seconds for better responsiveness)
    const interval = setInterval(fetchSuperAdminStats, 30 * 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Function to update current user's online status
  const updateOnlineStatus = async () => {
    try {
      // Display loading spinner while updating
      setLoading(true);
      
      // Call the API to update the current user's lastLoginAt
      const response = await fetch('/api/users/online', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store'
      });
      
      if (response.ok) {
        console.log('Successfully updated online status');
        
        // Add a small delay to ensure database updates are completed
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Immediately fetch updated stats with cache busting
        const timestamp = new Date().getTime();
        const statsResponse = await fetch(`/api/statistics/superadmin?t=${timestamp}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Accept': 'application/json'
          }
        });
        
        try {
          if (statsResponse.ok) {
            const contentType = statsResponse.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
              console.error('Invalid content type received on refresh:', contentType);
              throw new Error('Server returned invalid content type');
            }
            
            const data = await statsResponse.json();
            if (data.success && data.statistics) {
              console.log('Updated stats after refresh:', data.statistics);
              setStats(data.statistics);
            } else {
              console.error('Invalid response format after refresh');
            }
          } else {
            console.error('Failed to fetch updated stats after refresh:', statsResponse.status);
          }
        } catch (parseError) {
          console.error('Error parsing response after refresh:', parseError);
        }
      } else {
        console.error('Failed to update online status:', response.status);
      }
    } catch (error) {
      console.error('Error updating online status:', error);
    } finally {
      setLoading(false);
    }
  };

  // Helper to format dates
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never logged in';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Error formatting date:', error, dateString);
      return 'Invalid date';
    }
  };
  
  // Helper to format currency
  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount);
  };
  
  // Helper to get plan color
  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'free': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      case 'basic': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'pro': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'enterprise': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };
  
  // Helper to get role badge
  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'superadmin': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'admin': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'user': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
        <strong className="font-bold">Error!</strong>
        <span className="block sm:inline"> {error}</span>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative" role="alert">
        <strong className="font-bold">Warning!</strong>
        <span className="block sm:inline"> No dashboard data available.</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Online Users Card */}
      <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden md:col-span-1">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-100 dark:bg-green-900 rounded-full p-3">
                <svg className="h-6 w-6 text-green-600 dark:text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                    Online Users (Last 30 min)
                  </dt>
                  <dd>
                    <div className="text-lg font-bold text-gray-900 dark:text-white">
                      {stats.onlineUsers.count}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
            <button
              onClick={updateOnlineStatus}
              className="text-xs bg-green-100 hover:bg-green-200 text-green-800 font-semibold py-1 px-2 rounded flex items-center"
              title="Update your online status and refresh"
            >
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <div className="font-medium text-gray-900 dark:text-white mb-2">Currently Online</div>
            {stats.onlineUsers.users.length > 0 ? (
              <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-600">
                {stats.onlineUsers.users.map((user) => (
                  <li key={user._id} className="py-3 flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                        <span className="text-gray-700 dark:text-gray-300">
                          {user.firstName?.charAt(0) || ''}{user.lastName?.charAt(0) || ''}
                        </span>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          Last seen: {formatDate(user.lastLoginAt)}
                        </p>
                      </div>
                    </div>
                    <div>
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadge(user.role)}`}>
                        {user.role}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-3">
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">No users currently online</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Click the "Refresh" button to update your online status
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Daily PayPal Income Card */}
      <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden md:col-span-1">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-blue-100 dark:bg-blue-900 rounded-full p-3">
              <svg className="h-6 w-6 text-blue-600 dark:text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  Today's Income (PayPal)
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {formatCurrency(stats.paymentStats.dailyIncome, stats.paymentStats.currency)}
                  </div>
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <div className="font-medium text-gray-900 dark:text-white mb-2">Today's Transactions</div>
            {stats.paymentStats.transactions.length > 0 ? (
              <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-600">
                {stats.paymentStats.transactions.map((transaction) => (
                  <li key={transaction.id} className="py-3 flex justify-between">
                    <span className="text-gray-600 dark:text-gray-300 truncate" style={{ maxWidth: '180px' }}>
                      {transaction.id}
                    </span>
                    <div className="flex flex-col items-end">
                      <span className="text-gray-900 dark:text-white font-medium">
                        {formatCurrency(transaction.amount, transaction.currency)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(transaction.timestamp)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">No transactions today</p>
            )}
          </div>
        </div>
      </div>

      {/* Latest Users Card */}
      <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden md:col-span-1">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-purple-100 dark:bg-purple-900 rounded-full p-3">
              <svg className="h-6 w-6 text-purple-600 dark:text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  Latest Registered Users
                </dt>
                <dd>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {stats.userStats.totalUsers} <span className="text-sm font-normal">total users</span>
                  </div>
                </dd>
              </dl>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700 px-4 py-4 sm:px-6">
          <div className="text-sm">
            <div className="font-medium text-gray-900 dark:text-white mb-2">Recently Joined</div>
            {stats.latestUsers.length > 0 ? (
              <ul className="mt-3 divide-y divide-gray-200 dark:divide-gray-600">
                {stats.latestUsers.map((user) => (
                  <li key={user._id} className="py-3 flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                        <span className="text-gray-700 dark:text-gray-300">
                          {user.firstName?.charAt(0) || ''}{user.lastName?.charAt(0) || ''}
                        </span>
                      </div>
                      <div className="ml-3">
                        <Link href={`/users/${user._id}`}>
                          <p className="text-sm font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">
                            {user.firstName} {user.lastName}
                          </p>
                        </Link>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatDate(user.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div>
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getPlanColor(user.plan)}`}>
                        {user.plan}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">No recent user registrations</p>
            )}
          </div>
        </div>
      </div>

      {/* Visitor Activity Chart */}
      <div className="md:col-span-3">
        <VisitorChart 
          hours={1} 
          domain="certcop.freshbeats.ai" 
          refreshInterval={30} 
        />
      </div>

      {/* Users by Plan Chart */}
      <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden md:col-span-3">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Users by Plan</h3>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-4">
            {stats.userStats.usersByPlan.map((plan) => {
              const planName = plan._id || 'Unknown';
              const percentage = (plan.count / stats.userStats.totalUsers) * 100;
              
              return (
                <div key={planName} className="bg-white dark:bg-gray-700 overflow-hidden shadow rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate capitalize">
                        {planName} Plan
                      </dt>
                      <dd className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">
                        {plan.count}
                      </dd>
                      <dd className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {percentage.toFixed(1)}% of users
                      </dd>
                    </dl>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
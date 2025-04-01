'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface PlanUsageProps {
  userPlan: string;
}

export default function PlanUsage({ userPlan }: PlanUsageProps) {
  const [planData, setPlanData] = useState({
    plan: userPlan || 'free',
    maxCertificates: 3,
    currentCertificates: 0,
    usagePercent: 0,
    loading: true,
    userRole: '',
  });

  // Fetch user role
  useEffect(() => {
    async function fetchUserRole() {
      try {
        const response = await fetch('/api/users/plan');
        if (response.ok) {
          const data = await response.json();
          setPlanData(prev => ({
            ...prev,
            userRole: data.role || 'user'
          }));
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
      }
    }
    
    fetchUserRole();
  }, []);

  // Determine plan limits based on the user's plan
  useEffect(() => {
    const planLimits = {
      'free': 3,
      'basic': 10,
      'pro': 50,
      'enterprise': 999999 // Effectively unlimited
    };

    setPlanData(prev => ({
      ...prev,
      maxCertificates: planLimits[prev.plan as keyof typeof planLimits] || 3
    }));
  }, [userPlan]);

  // Fetch the current certificate count
  useEffect(() => {
    async function fetchCertificateCount() {
      try {
        const response = await fetch('/api/certificates/count');
        if (response.ok) {
          const data = await response.json();
          const usagePercent = Math.min(Math.round((data.count / planData.maxCertificates) * 100), 100);
          
          setPlanData(prev => ({
            ...prev,
            currentCertificates: data.count,
            usagePercent: usagePercent,
            loading: false
          }));
        } else {
          console.error('Failed to fetch certificate count');
          setPlanData(prev => ({ ...prev, loading: false }));
        }
      } catch (error) {
        console.error('Error fetching certificate count:', error);
        setPlanData(prev => ({ ...prev, loading: false }));
      }
    }

    fetchCertificateCount();
  }, [planData.maxCertificates]);

  const getBarColor = () => {
    const percent = planData.usagePercent;
    if (percent <= 50) return 'bg-green-500';
    if (percent <= 80) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Plan Usage</h2>
          <div className="flex items-center">
            {planData.userRole === 'admin' || planData.userRole === 'superadmin' ? (
              <div className="flex flex-col">
                <div className="flex items-center">
                  <span className="text-sm text-gray-500 dark:text-gray-400 mr-2">Enterprise Plan</span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                    {planData.userRole === 'superadmin' ? 'Global Administrator' : 'Administrator'}
                  </span>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Unlimited resources
                </span>
              </div>
            ) : (
              <div className="flex items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400 mr-2">
                  {planData.plan.charAt(0).toUpperCase() + planData.plan.slice(1)} Plan
                </span>
                {planData.plan !== 'enterprise' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    Upgrade available
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        {planData.plan !== 'enterprise' && planData.userRole === 'user' && (
          <Link
            href="/pricing"
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Upgrade Plan
          </Link>
        )}
      </div>

      {planData.loading ? (
        <div className="animate-pulse h-6 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
      ) : (
        <div className="mb-2">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium text-gray-700 dark:text-gray-300">
              Certificate Usage
            </span>
            <span className="text-gray-500 dark:text-gray-400">
              {planData.currentCertificates}/{planData.maxCertificates}
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
            <div 
              className={`${getBarColor()} h-2.5 rounded-full`}
              style={{ width: `${planData.usagePercent}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="mt-4">
        {planData.currentCertificates >= planData.maxCertificates ? (
          <div className="text-sm text-red-600 dark:text-red-400">
            <p>You've reached your certificate limit. Please upgrade your plan to add more certificates.</p>
            <Link
              href="/pricing"
              className="mt-2 inline-block px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Upgrade Now
            </Link>
          </div>
        ) : (
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <p>You can add up to {planData.maxCertificates - planData.currentCertificates} more certificates with your current plan.</p>
            {planData.usagePercent > 80 && (
              <p className="mt-2 text-yellow-600 dark:text-yellow-400">
                You're approaching your plan limit. Consider upgrading soon.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
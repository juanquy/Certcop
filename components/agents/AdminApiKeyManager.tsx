"use client";

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { ClipboardIcon, ArrowPathIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

const AdminApiKeyManager = () => {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin' || session?.user?.role === 'superadmin';
  const [adminApiKey, setAdminApiKey] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [generated, setGenerated] = useState<boolean>(false);

  const generateAdminApiKey = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/users/apikey/admin');
      if (!response.ok) {
        throw new Error('Failed to generate admin API key');
      }
      const data = await response.json();
      setAdminApiKey(data.apiKey);
      setGenerated(true);
      setLoading(false);
    } catch (err) {
      setError('Failed to generate admin API key');
      setLoading(false);
    }
  };

  const copyToClipboard = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(true);
      // Reset copied state after 3 seconds
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      setError('Failed to copy to clipboard');
    }
  };

  // Only render for admin users
  if (!isAdmin) {
    return null;
  }

  return (
    <div className="bg-purple-50 dark:bg-purple-900 border border-purple-200 dark:border-purple-800 shadow overflow-hidden sm:rounded-lg mb-6">
      <div className="px-4 py-5 border-b border-purple-200 dark:border-purple-800 sm:px-6">
        <div className="flex items-center">
          <ShieldCheckIcon className="h-6 w-6 text-purple-600 dark:text-purple-400 mr-2" />
          <h3 className="text-lg leading-6 font-medium text-purple-900 dark:text-purple-200">
            Admin Global API Key
          </h3>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-purple-600 dark:text-purple-300">
          Generate a temporary global API key for testing agents (administrator use only).
        </p>
      </div>
      <div className="px-4 py-5 sm:p-6">
        {generated ? (
          <div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-purple-700 dark:text-purple-300 mb-2">
                Global Test API Key:
              </label>
              <div className="flex">
                <input
                  type="text"
                  value={adminApiKey}
                  readOnly
                  className="flex-grow px-3 py-2 border border-purple-300 dark:border-purple-600 rounded-l-md shadow-sm placeholder-purple-400 dark:placeholder-purple-500 focus:outline-none focus:ring-purple-500 focus:border-purple-500 text-sm bg-white dark:bg-gray-800 text-purple-900 dark:text-purple-100"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(adminApiKey)}
                  className="inline-flex items-center px-4 py-2 border border-purple-300 dark:border-purple-600 shadow-sm text-sm font-medium rounded-none text-purple-700 dark:text-purple-200 bg-white dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
                >
                  <ClipboardIcon className="h-4 w-4 mr-1" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={generateAdminApiKey}
                  disabled={loading}
                  className="inline-flex items-center px-4 py-2 border border-purple-300 dark:border-purple-600 border-l-0 shadow-sm text-sm font-medium rounded-r-md text-purple-700 dark:text-purple-200 bg-white dark:bg-gray-800 hover:bg-purple-50 dark:hover:bg-purple-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
                >
                  <ArrowPathIcon className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                  {loading ? 'Generating...' : 'Regenerate'}
                </button>
              </div>
              <p className="mt-2 text-sm text-purple-600 dark:text-purple-300">
                This key is temporary and for testing purposes only. It is not stored in the database.
              </p>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900 border-l-4 border-yellow-400 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700 dark:text-yellow-200">
                    <strong>Security Alert:</strong> This global admin key bypasses user-specific permissions. Only use it for testing and never share it with non-administrators.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 rounded-md mt-4">
              <h4 className="text-sm font-medium text-purple-900 dark:text-purple-100 mb-2">Testing Usage:</h4>
              <div className="bg-gray-100 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                <pre className="text-xs text-purple-800 dark:text-purple-300">
{`# Linux Agent (Admin Testing)
./certcop-agent-linux-amd64 --api-key ${adminApiKey}

# Windows Agent (Admin Testing)
certcop-agent-windows-amd64.exe --api-key ${adminApiKey}`}
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div>
            {error && <div className="text-red-500 dark:text-red-400 mb-4">{error}</div>}
            <button
              type="button"
              onClick={generateAdminApiKey}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
            >
              <ShieldCheckIcon className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Generating Admin Key...' : 'Generate Admin API Key'}
            </button>
            <p className="mt-2 text-sm text-purple-600 dark:text-purple-300">
              Generate a temporary administrator API key for testing purposes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminApiKeyManager;
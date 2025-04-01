"use client";

import { useState, useEffect } from 'react';
import { ClipboardIcon, ArrowPathIcon } from '@heroicons/react/24/outline';

interface ApiKeyManagerProps {
  userRole: string;
}

const ApiKeyManager: React.FC<ApiKeyManagerProps> = ({ userRole }) => {
  const [apiKey, setApiKey] = useState<string>('');
  const [adminApiKey, setAdminApiKey] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [regenerating, setRegenerating] = useState<boolean>(false);
  
  const isAdmin = userRole === 'admin' || userRole === 'superadmin';

  const fetchApiKey = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/users/apikey');
      if (!response.ok) {
        throw new Error('Failed to fetch API key');
      }
      const data = await response.json();
      setApiKey(data.apiKey);
      setLoading(false);
    } catch (err) {
      setError('Failed to load API key');
      setLoading(false);
    }
  };

  const regenerateApiKey = async () => {
    setRegenerating(true);
    try {
      const response = await fetch('/api/users/apikey', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to regenerate API key');
      }
      
      const data = await response.json();
      setApiKey(data.apiKey);
      setRegenerating(false);
      setCopied(false);
    } catch (err) {
      setError('Failed to regenerate API key');
      setRegenerating(false);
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

  useEffect(() => {
    fetchApiKey();
  }, []);

  // Apply a greyed-out style for admins
  const containerClassName = isAdmin 
    ? "bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6 opacity-70"
    : "bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6";

  return (
    <div className={containerClassName}>
      <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700 sm:px-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          API Key
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          {isAdmin ? 
            "For regular users. As an admin, you should use the Admin Global API Key below." :
            "Use this key to authenticate your agents when connecting to the CertCop server."}
        </p>
      </div>
      <div className="px-4 py-5 sm:p-6">
        {loading ? (
          <div className="animate-pulse flex space-x-4">
            <div className="flex-1 space-y-4 py-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            </div>
          </div>
        ) : error ? (
          <div className="text-red-500 dark:text-red-400">{error}</div>
        ) : (
          <div>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Your API Key:
              </label>
              <div className="flex">
                <input
                  type="text"
                  value={apiKey}
                  readOnly
                  className="flex-grow px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-l-md shadow-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(apiKey)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-none text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <ClipboardIcon className="h-4 w-4 mr-1" />
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={regenerateApiKey}
                  disabled={regenerating}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 border-l-0 shadow-sm text-sm font-medium rounded-r-md text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <ArrowPathIcon className={`h-4 w-4 mr-1 ${regenerating ? 'animate-spin' : ''}`} />
                  {regenerating ? 'Regenerating...' : 'Regenerate'}
                </button>
              </div>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                This key is unique to your account. Use it when configuring your agents.
              </p>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900 border-l-4 border-yellow-400 p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-yellow-700 dark:text-yellow-200">
                    <strong>Important:</strong> Regenerating your API key will invalidate the previous key. All agents using the old key will need to be updated.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Usage Example:</h4>
              <div className="bg-gray-100 dark:bg-gray-900 p-3 rounded overflow-x-auto">
                <pre className="text-xs text-gray-800 dark:text-gray-300">
{`# Linux Agent
./certcop-agent-linux-amd64 --api-key ${apiKey}

# Windows Agent
certcop-agent-windows-amd64.exe --api-key ${apiKey}`}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApiKeyManager;
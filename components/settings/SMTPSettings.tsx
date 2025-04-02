'use client';

import { useState, FormEvent, useEffect } from 'react';
import { toast } from 'react-hot-toast';

interface SMTPSettingsProps {
  initialSettings?: {
    server: string;
    port: number;
    username: string;
    password: string;
    secure: boolean;
    fromEmail: string;
    fromName: string;
    method: 'smtp' | 'sendmail' | 'postfix';
    sendmailPath?: string;
    postfixPath?: string;
  };
}

export default function SMTPSettings({ initialSettings }: SMTPSettingsProps) {
  const [settings, setSettings] = useState({
    method: initialSettings?.method || 'smtp',
    server: initialSettings?.server || '',
    port: initialSettings?.port || 587,
    username: initialSettings?.username || '',
    password: initialSettings?.password || '',
    secure: initialSettings?.secure ?? true,
    fromEmail: initialSettings?.fromEmail || '',
    fromName: initialSettings?.fromName || 'CertCop',
    sendmailPath: initialSettings?.sendmailPath || '/usr/sbin/sendmail',
    postfixPath: initialSettings?.postfixPath || '/usr/sbin/postfix',
  });
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    // Fetch SMTP settings from the server
    async function fetchSMTPSettings() {
      try {
        const response = await fetch('/api/settings/smtp');
        if (response.ok) {
          const data = await response.json();
          if (data.settings) {
            setSettings({
              method: data.settings.method || 'smtp',
              server: data.settings.server || '',
              port: data.settings.port || 587,
              username: data.settings.username || '',
              password: data.settings.password ? '••••••••' : '', // Password placeholder
              secure: data.settings.secure ?? true,
              fromEmail: data.settings.fromEmail || '',
              fromName: data.settings.fromName || 'CertCop',
              sendmailPath: data.settings.sendmailPath || '/usr/sbin/sendmail',
              postfixPath: data.settings.postfixPath || '/usr/sbin/postfix',
            });
          }
        }
      } catch (error) {
        console.error('Error fetching SMTP settings:', error);
      } finally {
        setLoadingSettings(false);
      }
    }

    fetchSMTPSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Replace placeholder with empty string when saving
      const settingsToSave = {
        ...settings,
        password: settings.password === '••••••••' ? undefined : settings.password
      };

      const response = await fetch('/api/settings/smtp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settingsToSave),
      });

      if (response.ok) {
        toast.success('SMTP settings saved successfully');
      } else {
        const error = await response.json();
        toast.error(`Failed to save settings: ${error.message || 'Unknown error'}`);
      }
    } catch (error) {
      toast.error('Failed to save SMTP settings');
      console.error('Error saving SMTP settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    setTestLoading(true);

    try {
      // Replace placeholder with empty string when testing
      const settingsToTest = {
        ...settings,
        password: settings.password === '••••••••' ? undefined : settings.password
      };

      const response = await fetch('/api/settings/smtp/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settingsToTest),
      });

      const data = await response.json();
      
      if (response.ok) {
        let successMessage = '';
        switch (settings.method) {
          case 'smtp':
            successMessage = 'SMTP connection successful';
            break;
          case 'sendmail':
            successMessage = 'Sendmail configuration successful';
            break;
          case 'postfix':
            successMessage = 'Postfix configuration successful';
            break;
          default:
            successMessage = 'Email configuration successful';
        }
        toast.success(successMessage);
      } else {
        let errorPrefix = '';
        switch (settings.method) {
          case 'smtp':
            errorPrefix = 'SMTP test failed: ';
            break;
          case 'sendmail':
            errorPrefix = 'Sendmail test failed: ';
            break;
          case 'postfix':
            errorPrefix = 'Postfix test failed: ';
            break;
          default:
            errorPrefix = 'Email test failed: ';
        }
        toast.error(`${errorPrefix}${data.message || 'Unknown error'}`);
      }
    } catch (error) {
      toast.error(`Failed to test ${settings.method.toUpperCase()} configuration`);
      console.error(`Error testing ${settings.method} connection:`, error);
    } finally {
      setTestLoading(false);
    }
  };

  if (loadingSettings) {
    return <div className="p-4">Loading SMTP settings...</div>;
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6">
      <div className="px-4 py-5 sm:px-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          SMTP Settings
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          Configure email server for notifications.
        </p>
      </div>
      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-5 sm:p-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="method" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Mail Method
              </label>
              <select
                id="method"
                name="method"
                value={settings.method}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="smtp">SMTP</option>
                <option value="sendmail">Sendmail</option>
                <option value="postfix">Postfix</option>
              </select>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Choose how emails should be sent from the system
              </p>
            </div>

            {settings.method === 'smtp' && (
              <>
                <div>
                  <label htmlFor="server" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    SMTP Server
                  </label>
                  <input
                    type="text"
                    name="server"
                    id="server"
                    placeholder="smtp.example.com"
                    value={settings.server}
                    onChange={handleChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </>
            )}
            
            {settings.method === 'sendmail' && (
              <div className="sm:col-span-2">
                <label htmlFor="sendmailPath" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Sendmail Path
                </label>
                <input
                  type="text"
                  name="sendmailPath"
                  id="sendmailPath"
                  placeholder="/usr/sbin/sendmail"
                  value={settings.sendmailPath}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            )}
            
            {settings.method === 'postfix' && (
              <div className="sm:col-span-2">
                <label htmlFor="postfixPath" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Postfix Path
                </label>
                <input
                  type="text"
                  name="postfixPath"
                  id="postfixPath"
                  placeholder="/usr/sbin/postfix"
                  value={settings.postfixPath}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            )}
            
            {settings.method === 'smtp' && (
              <div>
                <label htmlFor="port" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  SMTP Port
                </label>
                <input
                  type="number"
                  name="port"
                  id="port"
                  placeholder="587"
                  value={settings.port}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            )}
            {settings.method === 'smtp' && (
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  SMTP Username
                </label>
                <input
                  type="text"
                  name="username"
                  id="username"
                  placeholder="noreply@example.com"
                  value={settings.username}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            )}
            {settings.method === 'smtp' && (
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  SMTP Password
                </label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  placeholder="••••••••"
                  value={settings.password}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            )}
            <div>
              <label htmlFor="fromEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                From Email
              </label>
              <input
                type="email"
                name="fromEmail"
                id="fromEmail"
                placeholder="noreply@example.com"
                value={settings.fromEmail}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="fromName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                From Name
              </label>
              <input
                type="text"
                name="fromName"
                id="fromName"
                placeholder="CertCop"
                value={settings.fromName}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>
            {settings.method === 'smtp' && (
              <div className="sm:col-span-2">
                <div className="flex items-center">
                  <input 
                    id="secure" 
                    name="secure" 
                    type="checkbox" 
                    checked={settings.secure}
                    onChange={handleChange}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="secure" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Use secure connection (TLS/SSL)
                  </label>
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600 disabled:opacity-50"
              onClick={testConnection}
              disabled={testLoading}
            >
              {testLoading ? 'Testing...' : `Test ${settings.method === 'smtp' ? 'SMTP Connection' : settings.method === 'sendmail' ? 'Sendmail' : 'Postfix'}`}
            </button>
            <button
              type="submit"
              className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
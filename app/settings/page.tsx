import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import WebsiteBasicSettings from '@/components/settings/WebsiteBasicSettings';
import PaymentSettings from '@/components/settings/PaymentSettings';
import FileUploadSettings from '@/components/settings/FileUploadSettings';
import WebsiteSettings from '@/components/settings/WebsiteSettings';
import SMTPSettings from '@/components/settings/SMTPSettings';

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  const isAdmin = session.user.role === 'admin' || session.user.role === 'superadmin';
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Settings
        </h1>
        
        {/* Website Customization Settings (Admin Only) */}
        {isAdmin && (
          <>
            {/* Full Website Settings with tabs */}
            <div className="mb-6">
              <WebsiteSettings />
            </div>
            
            {/* File Upload Settings section removed as it's now integrated in Website Settings */}
            
            {/* Payment Settings (SuperAdmin Only) */}
            <div className="mb-6">
              <PaymentSettings userRole={session.user.role} />
            </div>
          </>
        )}
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6">
          <div className="px-4 py-5 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
              Application Settings
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Configure global application settings.
            </p>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-5 sm:p-0">
            <dl className="sm:divide-y sm:divide-gray-200 dark:sm:divide-gray-700">
              
              {/* Email Notifications */}
              <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:py-5 sm:px-6">
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Email Notifications
                </dt>
                <dd className="mt-1 flex text-sm text-gray-900 dark:text-white sm:col-span-2 sm:mt-0">
                  <div className="flex items-center">
                    <input 
                      id="email-notifications" 
                      name="email-notifications" 
                      type="checkbox" 
                      defaultChecked
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="email-notifications" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                      Enable email notifications for certificate expiration
                    </label>
                  </div>
                </dd>
              </div>

              {/* Notification Time */}
              <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:py-5 sm:px-6">
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Notification Time
                </dt>
                <dd className="mt-1 flex text-sm text-gray-900 dark:text-white sm:col-span-2 sm:mt-0">
                  <div className="flex items-center space-x-4">
                    <div>
                      <label htmlFor="notification-days" className="sr-only">Days before expiration</label>
                      <select 
                        id="notification-days" 
                        name="notification-days" 
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        defaultValue="30"
                      >
                        <option value="7">7 days</option>
                        <option value="14">14 days</option>
                        <option value="30">30 days</option>
                        <option value="60">60 days</option>
                        <option value="90">90 days</option>
                      </select>
                    </div>
                    <span className="text-gray-500 dark:text-gray-400">before certificate expiration</span>
                  </div>
                </dd>
              </div>

              {/* Scan Frequency */}
              <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:py-5 sm:px-6">
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Scan Frequency
                </dt>
                <dd className="mt-1 flex text-sm text-gray-900 dark:text-white sm:col-span-2 sm:mt-0">
                  <div className="flex items-center space-x-4">
                    <div>
                      <label htmlFor="scan-frequency" className="sr-only">Scan frequency</label>
                      <select 
                        id="scan-frequency" 
                        name="scan-frequency" 
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        defaultValue="daily"
                      >
                        <option value="hourly">Hourly</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                  </div>
                </dd>
              </div>

              {/* Auto-Renewal */}
              <div className="py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:py-5 sm:px-6">
                <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Auto-Renewal
                </dt>
                <dd className="mt-1 flex text-sm text-gray-900 dark:text-white sm:col-span-2 sm:mt-0">
                  <div className="flex items-center">
                    <input 
                      id="auto-renewal" 
                      name="auto-renewal" 
                      type="checkbox" 
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="auto-renewal" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                      Attempt automatic renewal of supported certificates
                    </label>
                  </div>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* SMTP Settings */}
        {isAdmin && <SMTPSettings />}
        
        {/* API Configuration section removed as it's not needed for the agent-based configuration */}
      </div>
    </DashboardLayout>
  );
}
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AgentBinaryUploadWrapper from '@/components/agents/AgentBinaryUploadWrapper';
import dynamic from 'next/dynamic';

// Use dynamic imports with no SSR for components that use browser-only features like clipboard
const ApiKeyManager = dynamic(
  () => import('@/components/agents/ApiKeyManager').then(mod => ({ default: mod.default })),
  { 
    ssr: false,
    loading: () => <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6 p-4">Loading API key manager...</div>
  }
);

const AdminApiKeyManager = dynamic(
  () => import('@/components/agents/AdminApiKeyManager').then(mod => ({ default: mod.default })),
  { 
    ssr: false,
    loading: () => <div className="bg-purple-50 dark:bg-purple-900 shadow overflow-hidden sm:rounded-lg mb-6 p-4">Loading admin API key manager...</div>
  }
);

export default async function AgentReleasesPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  const isAdmin = session.user.role === 'admin' || session.user.role === 'superadmin';
  
  return (
    <DashboardLayout 
      userName={session.user.name || 'User'}
      userId={session.user.id}
      userRole={session.user.role}
    >
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Agent Downloads
          </h1>
        </div>
        
        <div className="space-y-6">
          {/* API Key Management Section */}
          <ApiKeyManager userRole={session.user.role} />

          {/* Admin API Key Section (only for admins) */}
          {isAdmin && <AdminApiKeyManager />}
          
          {/* Agent binary download info */}
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
                CertCop Agents
              </h3>
              <p className="mt-2 max-w-4xl text-sm text-gray-500 dark:text-gray-400">
                Download and install CertCop agents on your servers to automatically discover and monitor SSL/TLS certificates. 
                Agents run as a background service and report certificate information back to your CertCop dashboard.
              </p>
            </div>
            <div className="px-4 py-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg">
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2 flex items-center">
                    <svg className="w-6 h-6 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34"></path>
                      <path d="M3 15h12"></path>
                    </svg>
                    Linux Agent (64-bit)
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    For Debian, Ubuntu, CentOS, RHEL, and other Linux distributions.
                  </p>
                  <a href="/api/agents/download/linux-amd64" 
                     className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                    <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    Download Linux Agent
                  </a>
                </div>
                
                <div className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg">
                  <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2 flex items-center">
                    <svg className="w-6 h-6 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                      <line x1="8" y1="21" x2="16" y2="21"></line>
                      <line x1="12" y1="17" x2="12" y2="21"></line>
                    </svg>
                    Windows Agent (64-bit)
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    For Windows Server 2016, 2019, 2022, and Windows 10/11.
                  </p>
                  <a href="/api/agents/download/windows-amd64" 
                     className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                    <svg className="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    Download Windows Agent
                  </a>
                </div>
              </div>
            </div>
          </div>
          
          {/* Installation instructions */}
          <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
                Installation Instructions
              </h3>
            </div>
            <div className="px-4 py-5 sm:p-6">
              <div className="mb-8">
                <h4 className="text-md font-medium text-gray-900 dark:text-white mb-2">Linux Installation</h4>
                <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-300">
{`# Make the agent executable
chmod +x certcop-agent-linux-amd64

# Run the agent with your API key (get your key from the API Key section above)
./certcop-agent-linux-amd64 --api-key YOUR_API_KEY

# To install as a service
sudo mv certcop-agent-linux-amd64 /usr/local/bin/
sudo certcop-agent-linux-amd64 --install-service

# To start the service
sudo systemctl start certcop-agent`}
                  </pre>
                </div>
              </div>
              
              <div>
                <h4 className="text-md font-medium text-gray-900 dark:text-white mb-2">Windows Installation</h4>
                <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-300">
{`# Run the agent with your API key (get your key from the API Key section above)
certcop-agent-windows-amd64.exe --api-key YOUR_API_KEY

# To install as a service (run as Administrator)
certcop-agent-windows-amd64.exe --install-service

# To start the service
sc start CertCopAgent`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
          
          {/* Only show upload form and release history table to admins */}
          {isAdmin && (
            <>
              <AgentBinaryUploadWrapper />
              
              {/* Release history table */}
              <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
                <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700 sm:px-6">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">Release History</h3>
                  <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
                    A list of all agent releases available for download.
                  </p>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Version
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Platform
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Release Date
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {/* Sample release history - In a real app, this would be loaded from a database */}
                      <tr>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          1.0.1
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          Linux (64-bit)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          March 29, 2025
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Latest
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <a href="/api/agents/download/linux-amd64" className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-400 mr-3">
                            Download
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          1.0.1
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          Windows (64-bit)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          March 29, 2025
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Latest
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <a href="/api/agents/download/windows-amd64" className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-400 mr-3">
                            Download
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          1.0.0
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          Linux (64-bit)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          March 15, 2025
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                            Stable
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <a href="#" className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-400 mr-3">
                            Download
                          </a>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
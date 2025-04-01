import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';
import Link from 'next/link';
import DashboardLayout from '@/components/layout/DashboardLayout';

export default async function AddAgentPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  await dbConnect();
  
  // Get or create API key for the user
  const user = await User.findById(session.user.id);
  if (!user) {
    throw new Error('User not found');
  }
  
  // Generate API key if not exists
  if (!user.apiKey) {
    user.generateApiKey();
    await user.save();
  }
  
  const apiKey = user.apiKey;
  const serverUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const userName = session.user.name || 'User';
  
  return (
    <DashboardLayout 
      userName={userName}
      userId={session.user.id}
      userRole={session.user.role}
    >
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Add New Agent
          </h1>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 border-b border-gray-200 dark:border-gray-700 sm:px-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
              Agent Setup Instructions
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Follow these steps to set up a new CertCop agent on your server.
            </p>
          </div>
          
          <div className="px-4 py-5 sm:p-6">
            <div className="mb-8">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 1: Download the agent</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                First, download the appropriate agent binary for your server from our agent releases page.
              </p>
              <Link 
                href="/agents/releases" 
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                Go to Agent Downloads
              </Link>
            </div>
            
            <div className="mb-8">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 2: Configure the agent</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-2">
                Use your unique API key to configure the agent. Keep this key secure - it allows the agent to authenticate with your CertCop account.
              </p>
              <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-md flex items-center mb-4">
                <code className="text-sm font-mono break-all text-gray-800 dark:text-gray-200 flex-grow">
                  {apiKey}
                </code>
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(apiKey);
                    // You would typically add a toast notification here
                  }}
                  className="ml-2 p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  title="Copy to clipboard"
                >
                  <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                    <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="mb-8">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 3: Install the agent</h4>
              
              <div className="mb-6">
                <h5 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-2">Linux Installation</h5>
                <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-300">
{`# Make the agent executable
chmod +x certcop-agent-linux-amd64

# Configure the agent with your API key
./certcop-agent-linux-amd64 --configure --api-key ${apiKey} --server-url ${serverUrl}

# Install as a service (requires root privileges)
sudo ./certcop-agent-linux-amd64 --install-service

# Start the service
sudo systemctl start certcop-agent`}
                  </pre>
                </div>
              </div>
              
              <div>
                <h5 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-2">Windows Installation</h5>
                <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-300">
{`# Open Command Prompt as Administrator

# Configure the agent with your API key
certcop-agent-windows-amd64.exe --configure --api-key ${apiKey} --server-url ${serverUrl}

# Install as a service
certcop-agent-windows-amd64.exe --install-service

# Start the service
sc start CertCopAgent`}
                  </pre>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 4: Verify installation</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                After installation, the agent will automatically report to your CertCop dashboard. To verify the installation:
              </p>
              <ol className="list-decimal list-inside space-y-2 text-gray-600 dark:text-gray-400">
                <li>Check your <Link href="/agents" className="text-blue-600 dark:text-blue-400 hover:underline">Agents dashboard</Link> to see if the new agent appears (may take up to 60 seconds)</li>
                <li>Verify the agent status shows as "Active"</li>
                <li>The agent will automatically scan for certificates and report them to your dashboard</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
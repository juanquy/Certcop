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
  // Ensure the server URL always has a protocol
  let serverUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  if (!serverUrl.startsWith('http://') && !serverUrl.startsWith('https://')) {
    serverUrl = `https://${serverUrl}`;
  }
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
                <code id="apiKeyValue" className="text-sm font-mono break-all text-gray-800 dark:text-gray-200 flex-grow select-all">
                  {apiKey}
                </code>
                <span className="ml-2 text-sm text-gray-500">Select & copy this key</span>
              </div>
              <p className="text-xs text-gray-500 italic">Note: Click the key above to select it, then press Ctrl+C or Cmd+C to copy</p>
            </div>
            
            <div className="mb-8">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 3: Create Configuration File</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-2">
                Create a file named <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">agent-config.json</code> with the following content:
              </p>
              <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded-md mb-2">
                <pre className="text-sm text-gray-800 dark:text-gray-200 overflow-x-auto select-all">
{`{
  "serverUrl": "${serverUrl}",
  "apiKey": "${apiKey}",
  "agentName": "my-server-agent",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "example.com"
  ],
  "logLevel": "info",
  "autoUpdate": true
}`}
                </pre>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Make sure to customize the <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">agentName</code> and <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">discoveryPaths</code> fields to match your environment.
              </p>
            </div>
            
            <div className="mb-8">
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 4: Run the Agent</h4>
              
              <div className="mb-6">
                <h5 className="text-md font-medium text-gray-800 dark:text-gray-200 mb-2">Linux Installation</h5>
                <div className="bg-gray-100 dark:bg-gray-900 p-4 rounded overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-300 select-all">
{`# Make the agent executable
chmod +x certcop-agent-linux-amd64

# Run the agent with config file
./certcop-agent-linux-amd64 -config agent-config.json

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
                  <pre className="text-sm text-gray-800 dark:text-gray-300 select-all">
{`# Open Command Prompt as Administrator

# Run the agent with config file
certcop-agent-windows-amd64.exe -config agent-config.json

# Install as a service
certcop-agent-windows-amd64.exe --install-service

# Start the service
sc start CertCopAgent`}
                  </pre>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Step 5: Verify installation</h4>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                After starting the agent, it will automatically register with the CertCop server and begin scanning for certificates.
                You should see it appear in the <Link href="/agents" className="text-blue-600 dark:text-blue-400 hover:underline">Agents dashboard</Link> within 30 seconds.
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
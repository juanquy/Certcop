'use client';

import DashboardLayout from '@/components/layout/DashboardLayout';

interface AddAgentContentProps {
  userName: string;
  apiKey: string;
  serverUrl: string;
}

export default function AddAgentContent({ userName, apiKey, serverUrl }: AddAgentContentProps) {
  return (
    <DashboardLayout userName={userName}>
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Add New Agent
        </h1>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg">
          <div className="px-6 py-5 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Agent Installation</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Follow these steps to install the CertCop Agent on your server.
            </p>
          </div>
          
          <div className="px-6 py-5">
            <div className="space-y-6">
              <div>
                <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-2">1. Download the Agent</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Download the agent binary for your operating system:
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <svg className="h-6 w-6 text-gray-500 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                      </svg>
                      <span className="text-md font-medium text-gray-900 dark:text-white">Linux (64-bit)</span>
                    </div>
                    <button
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      // To be implemented: download link
                    >
                      Download for Linux
                    </button>
                  </div>
                  
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center mb-3">
                      <svg className="h-6 w-6 text-gray-500 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-md font-medium text-gray-900 dark:text-white">Windows (64-bit)</span>
                    </div>
                    <button
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      // To be implemented: download link
                    >
                      Download for Windows
                    </button>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-2">2. Configure the Agent</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Create a configuration file named <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">agent-config.json</code> with the following content:
                </p>
                
                <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-4 overflow-x-auto">
                  <pre className="text-sm text-gray-800 dark:text-gray-200">
{`{
  "serverUrl": "${serverUrl}",
  "apiKey": "${apiKey}",
  "agentName": "my-server-agent",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "example.com"
  ],
  "logLevel": "info"
}`}
                  </pre>
                </div>
                
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  Customize the <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">agentName</code> and <code className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">discoveryPaths</code> fields to match your environment.
                </p>
              </div>
              
              <div>
                <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-2">3. Run the Agent</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Linux</h5>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-4">
                      <code className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                        chmod +x ./certcop-agent-linux-amd64<br/>
                        ./certcop-agent-linux-amd64 --config agent-config.json
                      </code>
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Windows (CMD)</h5>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-4">
                      <code className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                        certcop-agent-windows-amd64.exe --config agent-config.json
                      </code>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-2">4. Install as a Service (Optional)</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Linux Systemd</h5>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-4">
                      <code className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                        # Create a service file<br/>
                        cat > /etc/systemd/system/certcop-agent.service << EOF<br/>
                        [Unit]<br/>
                        Description=CertCop Agent<br/>
                        After=network.target<br/>
                        <br/>
                        [Service]<br/>
                        Type=simple<br/>
                        ExecStart=/path/to/certcop-agent --config /path/to/agent-config.json<br/>
                        Restart=on-failure<br/>
                        RestartSec=10<br/>
                        <br/>
                        [Install]<br/>
                        WantedBy=multi-user.target<br/>
                        EOF<br/>
                        <br/>
                        # Enable and start the service<br/>
                        systemctl enable certcop-agent<br/>
                        systemctl start certcop-agent
                      </code>
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Windows Service</h5>
                    <div className="bg-gray-50 dark:bg-gray-900 rounded-md p-4">
                      <code className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                        # Using NSSM (download from nssm.cc)<br/>
                        nssm install CertCopAgent c:\path\to\certcop-agent-windows-amd64.exe<br/>
                        nssm set CertCopAgent AppParameters --config c:\path\to\agent-config.json<br/>
                        nssm start CertCopAgent
                      </code>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-md font-semibold text-gray-900 dark:text-white mb-2">5. Verify Installation</h4>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  After starting the agent, it will automatically register with the CertCop server and begin scanning for certificates.
                  You should see it appear in the <a href="/agents" className="text-blue-600 dark:text-blue-400 hover:underline">Agents list</a> within 30 seconds.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
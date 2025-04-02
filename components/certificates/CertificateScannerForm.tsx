'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Agent {
  id: string;
  name: string;
  location: string;
  lastSeen: string;
}

interface CertificateScannerFormProps {
  userId: string;
  agents: Agent[];
}

export default function CertificateScannerForm({ userId, agents }: CertificateScannerFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [scanResults, setScanResults] = useState<any[]>([]);
  const [scanCompleted, setScanCompleted] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    scanType: 'domain',  // domain, file, agent, network
    domains: '',
    uploadFile: null as File | null,
    agentId: '',
    networkRange: '',
    scanPorts: '443',
    detectInternalCerts: true,
    recursiveSubdomains: false,
    maxDepth: 2,
    tags: '',
  });
  
  // Handle form input changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checkbox = e.target as HTMLInputElement;
      setFormData({
        ...formData,
        [name]: checkbox.checked,
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };
  
  // Handle file input changes
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFormData({
        ...formData,
        uploadFile: e.target.files[0],
      });
    }
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setSuccessMessage('');
    setScanResults([]);
    setScanCompleted(false);
    
    try {
      console.log(`Starting certificate scan with type: ${formData.scanType}`);
      
      // Prepare form data to submit to the API
      const formDataToSubmit = new FormData();
      formDataToSubmit.append('userId', userId);
      formDataToSubmit.append('scanType', formData.scanType);
      
      // Add scan-type-specific data
      if (formData.scanType === 'domain') {
        formDataToSubmit.append('domains', formData.domains);
        console.log(`Scanning domains: ${formData.domains}`);
      } else if (formData.scanType === 'file' && formData.uploadFile) {
        formDataToSubmit.append('file', formData.uploadFile);
        console.log(`Scanning from file: ${formData.uploadFile.name}`);
      } else if (formData.scanType === 'network') {
        formDataToSubmit.append('networkRange', formData.networkRange);
        console.log(`Scanning network range: ${formData.networkRange}`);
      } else if (formData.scanType === 'agent') {
        formDataToSubmit.append('agentId', formData.agentId);
        console.log(`Using agent: ${formData.agentId}`);
      }
      
      // Add common options
      formDataToSubmit.append('scanPorts', formData.scanPorts);
      formDataToSubmit.append('detectInternalCerts', String(formData.detectInternalCerts));
      formDataToSubmit.append('recursiveSubdomains', String(formData.recursiveSubdomains));
      formDataToSubmit.append('maxDepth', String(formData.maxDepth));
      formDataToSubmit.append('tags', formData.tags);
      
      // Call the API to perform the scan
      const response = await fetch('/api/certificates/scan', {
        method: 'POST',
        body: formDataToSubmit,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || 'Failed to run scanner');
      }
      
      const result = await response.json();
      console.log('Scan results:', result);
      
      // Update state with scan results
      setScanResults(result.certificates || []);
      setScanCompleted(true);
      setSuccessMessage(`Scan completed successfully! Found ${result.certificates?.length || 0} certificates.`);
      
      // If no certificates found, show a helpful message
      if (!result.certificates || result.certificates.length === 0) {
        setSuccessMessage('Scan completed, but no certificates were found. Try adjusting your scan parameters or checking the domain/IP is correct.');
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      setError(err.message || 'An error occurred while running the scanner');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Function to format date from ISO string
  const formatDate = (isoDate: string) => {
    return new Date(isoDate).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  // Function to add a certificate to the inventory
  const addToInventory = async (certificate: any) => {
    try {
      console.log('Adding certificate to inventory:', certificate);
      
      // Add some sensible defaults if not provided
      const certificateData = {
        name: certificate.name || `${certificate.domain} Certificate`,
        domain: certificate.domain,
        issuedBy: certificate.issuedBy,
        issuedTo: certificate.issuedTo || certificate.domain.split(':')[0],
        validFrom: certificate.validFrom,
        validTo: certificate.validTo,
        fingerprint: certificate.fingerprint || 'Not available',
        serialNumber: certificate.serialNumber || 'Not available',
        status: 'active',
        server: certificate.server || certificate.domain,
        certificateContent: certificate.certificateContent || 'Discovered through certificate scanner',
        privateKeySecured: false,
        organization: certificate.organization || 'Unknown',
        tags: certificate.tags || [],
      };
      
      // Call the API to add the certificate
      const response = await fetch('/api/certificates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(certificateData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add certificate to inventory');
      }
      
      const result = await response.json();
      console.log('Certificate added successfully:', result);
      
      // Show a success message
      alert(`Certificate for ${certificate.domain} added to inventory!`);
      
      // Update the scan results to mark this certificate as added
      setScanResults(prevResults => 
        prevResults.map(result => 
          result.domain === certificate.domain ? { ...result, addedToInventory: true } : result
        )
      );
      
      return true;
    } catch (err: any) {
      console.error('Error adding certificate to inventory:', err);
      alert(`Error adding certificate: ${err.message}`);
      return false;
    }
  };
  
  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Success and Error Messages */}
        {successMessage && (
          <div className="p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg dark:bg-green-200 dark:text-green-800" role="alert">
            {successMessage}
          </div>
        )}
        
        {error && (
          <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg dark:bg-red-200 dark:text-red-800" role="alert">
            {error}
          </div>
        )}
        
        {/* Scan Type Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Scan Type
          </label>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center">
              <input
                type="radio"
                id="scan-type-domain"
                name="scanType"
                value="domain"
                checked={formData.scanType === 'domain'}
                onChange={handleChange}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="scan-type-domain" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Domain List
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="radio"
                id="scan-type-file"
                name="scanType"
                value="file"
                checked={formData.scanType === 'file'}
                onChange={handleChange}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="scan-type-file" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Upload CSV/TXT File
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="radio"
                id="scan-type-network"
                name="scanType"
                value="network"
                checked={formData.scanType === 'network'}
                onChange={handleChange}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="scan-type-network" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Network Range (IP)
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="radio"
                id="scan-type-agent"
                name="scanType"
                value="agent"
                checked={formData.scanType === 'agent'}
                onChange={handleChange}
                disabled={agents.length === 0}
                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
              />
              <label
                htmlFor="scan-type-agent"
                className={`ml-2 block text-sm ${agents.length === 0 ? 'text-gray-400 dark:text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}
              >
                Use Agent{agents.length === 0 ? ' (No agents available)' : ''}
              </label>
            </div>
          </div>
        </div>
        
        {/* Domain List Input - show when scanType is domain */}
        {formData.scanType === 'domain' && (
          <div>
            <label htmlFor="domains" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Domains (One per line)
            </label>
            <textarea
              id="domains"
              name="domains"
              rows={4}
              placeholder="example.com
api.example.com
sub.example.com"
              value={formData.domains}
              onChange={handleChange}
              required={formData.scanType === 'domain'}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Enter one domain per line. You can also specify ports with a colon (e.g., example.com:8443).
            </p>
          </div>
        )}
        
        {/* File Upload - show when scanType is file */}
        {formData.scanType === 'file' && (
          <div>
            <label htmlFor="uploadFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Upload Domain List (CSV or TXT)
            </label>
            <input
              type="file"
              id="uploadFile"
              name="uploadFile"
              accept=".csv,.txt"
              onChange={handleFileChange}
              required={formData.scanType === 'file'}
              className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:text-gray-400 dark:file:bg-gray-700 dark:file:text-gray-300"
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Upload a CSV or TXT file with one domain per line.
            </p>
          </div>
        )}
        
        {/* Network Range Input - show when scanType is network */}
        {formData.scanType === 'network' && (
          <div>
            <label htmlFor="networkRange" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              IP Range (CIDR Notation)
            </label>
            <input
              type="text"
              id="networkRange"
              name="networkRange"
              placeholder="192.168.1.0/24"
              value={formData.networkRange}
              onChange={handleChange}
              required={formData.scanType === 'network'}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Enter network range in CIDR notation (e.g., 192.168.1.0/24) to scan an entire subnet.
              For smaller networks, you can also use IP ranges (e.g., 10.0.0.1-10.0.0.10).
            </p>
            <div className="mt-3 bg-blue-50 dark:bg-blue-900 p-3 rounded text-sm text-blue-800 dark:text-blue-200">
              <div className="font-medium mb-1">Common network ranges:</div>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>192.168.1.0/24</strong> - Standard home/small office network (254 hosts)</li>
                <li><strong>10.0.0.0/16</strong> - Large corporate network (65,534 hosts)</li>
                <li><strong>172.16.0.0/12</strong> - Private network (1,048,574 hosts)</li>
              </ul>
              <div className="mt-2 text-xs">
                <strong>Note:</strong> Large networks may take significant time to scan.
              </div>
            </div>
          </div>
        )}

        {/* Agent Selection - show when scanType is agent */}
        {formData.scanType === 'agent' && (
          <div>
            <label htmlFor="agentId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Agent
            </label>
            <select
              id="agentId"
              name="agentId"
              value={formData.agentId}
              onChange={handleChange}
              required={formData.scanType === 'agent'}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">Select an agent</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name} - {agent.location} (Last seen: {agent.lastSeen})
                </option>
              ))}
            </select>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              The selected agent will scan its local network for certificates.
            </p>
          </div>
        )}
        
        {/* Advanced Options - Collapsible */}
        <details className="group">
          <summary className="list-none flex items-center cursor-pointer">
            <h3 className="text-md font-medium text-gray-700 dark:text-gray-300">Advanced Options</h3>
            <span className="ml-2 text-gray-500 dark:text-gray-400 group-open:rotate-180">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </span>
          </summary>
          
          <div className="mt-4 space-y-4">
            {/* Scan Ports */}
            <div>
              <label htmlFor="scanPorts" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Ports to Scan (Comma Separated)
              </label>
              <input
                type="text"
                id="scanPorts"
                name="scanPorts"
                placeholder="443, 8443, 9443"
                value={formData.scanPorts}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Default is 443. Specify additional ports to scan separated by commas.
              </p>
            </div>
            
            {/* Detect Internal Certificates - only for agent scan */}
            {formData.scanType === 'agent' && (
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    type="checkbox"
                    id="detectInternalCerts"
                    name="detectInternalCerts"
                    checked={formData.detectInternalCerts}
                    onChange={handleChange}
                    className="h-4 w-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="detectInternalCerts" className="font-medium text-gray-700 dark:text-gray-300">
                    Detect Internal Certificates
                  </label>
                  <p className="text-gray-500 dark:text-gray-400">
                    Scan local network for certificates on private IP addresses.
                  </p>
                </div>
              </div>
            )}
            
            {/* Recursive Subdomain Scan */}
            {formData.scanType !== 'agent' && (
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    type="checkbox"
                    id="recursiveSubdomains"
                    name="recursiveSubdomains"
                    checked={formData.recursiveSubdomains}
                    onChange={handleChange}
                    className="h-4 w-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="recursiveSubdomains" className="font-medium text-gray-700 dark:text-gray-300">
                    Recursive Subdomain Discovery
                  </label>
                  <p className="text-gray-500 dark:text-gray-400">
                    Discover and scan subdomains recursively.
                  </p>
                </div>
              </div>
            )}
            
            {/* Max Depth - only shown if recursiveSubdomains is checked */}
            {formData.recursiveSubdomains && formData.scanType !== 'agent' && (
              <div>
                <label htmlFor="maxDepth" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Maximum Subdomain Depth
                </label>
                <select
                  id="maxDepth"
                  name="maxDepth"
                  value={formData.maxDepth}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                >
                  <option value="1">1 level</option>
                  <option value="2">2 levels</option>
                  <option value="3">3 levels</option>
                  <option value="4">4 levels</option>
                  <option value="5">5 levels (may take a long time)</option>
                </select>
              </div>
            )}
            
            {/* Tags for all discovered certificates */}
            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Tags (Comma Separated)
              </label>
              <input
                type="text"
                id="tags"
                name="tags"
                placeholder="e.g. scan, production, external"
                value={formData.tags}
                onChange={handleChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                These tags will be added to all discovered certificates.
              </p>
            </div>
          </div>
        </details>
        
        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => router.push('/certificates')}
            className="mr-3 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Scanning...
              </span>
            ) : (
              'Start Scan'
            )}
          </button>
        </div>
      </form>
      
      {/* Scan Results */}
      {scanCompleted && scanResults.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Scan Results</h3>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Domain
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Issuer
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Valid From
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Expires
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {scanResults.map((result, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {result.domain}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {result.status === 'success' ? (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          Found
                        </span>
                      ) : result.status === 'warning' ? (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                          Warning
                        </span>
                      ) : (
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                          Error
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {result.issuer}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(result.validFrom)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {formatDate(result.validTo)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {result.addedToInventory ? (
                        <span className="text-green-600 dark:text-green-400">
                          Added ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-400"
                          onClick={() => addToInventory(result)}
                        >
                          Add to Inventory
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="mt-4 flex justify-end">
            <div className="space-x-4">
              <button
                type="button"
                onClick={async () => {
                  // Filter out certificates that are already added
                  const unadded = scanResults.filter(result => !result.addedToInventory);
                  if (unadded.length === 0) {
                    alert('All certificates have already been added to inventory.');
                    return;
                  }
                  
                  // Confirm with the user
                  if (confirm(`Add all ${unadded.length} certificates to inventory?`)) {
                    // Add each certificate sequentially
                    let addedCount = 0;
                    for (const cert of unadded) {
                      const success = await addToInventory(cert);
                      if (success) addedCount++;
                    }
                    
                    alert(`Added ${addedCount} certificates to inventory.`);
                  }
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                Add All to Inventory
              </button>
              
              <button
                type="button"
                onClick={() => router.push('/certificates')}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Back to Certificates
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
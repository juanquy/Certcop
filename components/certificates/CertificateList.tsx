'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

interface Certificate {
  id: string;
  domain: string;
  name: string;
  issuer: string;
  subject: string;
  validFrom: string;
  validTo: string;
  expires: Date;
  status: 'active' | 'expiring' | 'expired';
  organization: string;
  fingerprint: string;
  server: string;
  lastChecked: string;
  source: 'manual' | 'agent' | 'scan';
}

interface CertificateListProps {
  certificates: Certificate[];
  totalCerts: number;
  currentPage: number;
  totalPages: number;
}

export default function CertificateList({ 
  certificates, 
  totalCerts,
  currentPage,
  totalPages
}: CertificateListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  // State for expanded row details
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  
  // Toggle expanded details
  const toggleRowDetails = (id: string) => {
    if (expandedRow === id) {
      setExpandedRow(null);
    } else {
      setExpandedRow(id);
    }
  };
  
  // Handle pagination
  const navigateToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', page.toString());
    router.push(`${pathname}?${params.toString()}`);
  };
  
  // Get status display info
  const getStatusInfo = (status: 'active' | 'expiring' | 'expired') => {
    switch (status) {
      case 'active':
        return {
          label: 'Active',
          classes: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
        };
      case 'expiring':
        return {
          label: 'Expiring Soon',
          classes: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
        };
      case 'expired':
        return {
          label: 'Expired',
          classes: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
        };
      default:
        return {
          label: 'Unknown',
          classes: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
        };
    }
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg">
      {certificates.length === 0 ? (
        <div className="p-8 text-center">
          <svg 
            className="mx-auto h-12 w-12 text-gray-400" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            aria-hidden="true"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth="2" 
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No certificates found</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Get started by adding a new certificate or scanning your domains.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/certificates/add"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Add Certificate
            </Link>
            <Link
              href="/certificates/monitor/run"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
            >
              Run Scanner
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Name
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Domain
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Issuer
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Expires
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {certificates.map((cert) => {
                  const { label, classes } = getStatusInfo(cert.status);
                  
                  return (
                    <>
                      <tr key={cert.id} className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700" onClick={() => toggleRowDetails(cert.id)}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          <div className="flex items-center">
                            <span>{cert.name}</span>
                            <button
                              className="ml-2 text-gray-400 hover:text-gray-500"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRowDetails(cert.id);
                              }}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                {expandedRow === cert.id ? (
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                ) : (
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                )}
                              </svg>
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {cert.domain}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {cert.issuer}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {cert.validTo}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${classes}`}>
                            {label}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 text-right">
                          <Link href={`/certificates/view/${cert.id}`} className="text-blue-600 hover:text-blue-900 dark:hover:text-blue-400 mr-3" onClick={(e) => e.stopPropagation()}>
                            View
                          </Link>
                          <Link href={`/certificates/edit/${cert.id}`} className="text-indigo-600 hover:text-indigo-900 dark:hover:text-indigo-400 mr-3" onClick={(e) => e.stopPropagation()}>
                            Edit
                          </Link>
                          <Link href={`/certificates/renew/${cert.id}`} className="text-green-600 hover:text-green-900 dark:hover:text-green-400" onClick={(e) => e.stopPropagation()}>
                            Renew
                          </Link>
                        </td>
                      </tr>
                      
                      {/* Expanded details row */}
                      {expandedRow === cert.id && (
                        <tr className="bg-gray-50 dark:bg-gray-700">
                          <td colSpan={6} className="px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Certificate Details</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Subject:</span> {cert.subject}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Valid From:</span> {cert.validFrom}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Last Checked:</span> {cert.lastChecked}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Organization:</span> {cert.organization}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Source:</span> {' '}
                                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    cert.source === 'manual' 
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                      : cert.source === 'agent' 
                                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                                        : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  }`}>
                                    {cert.source === 'manual' ? 'Manually Added' : 
                                     cert.source === 'agent' ? 'Agent Discovered' : 'Scan Discovered'}
                                  </span>
                                </p>
                              </div>
                              
                              <div>
                                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Technical Details</h4>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Server:</span> {cert.server}
                                </p>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-1">
                                  <span className="font-medium">Fingerprint:</span> <span className="font-mono text-xs">{cert.fingerprint}</span>
                                </p>
                                
                                <div className="mt-4">
                                  <Link
                                    href={`/certificates/verify/${cert.id}`}
                                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                  >
                                    Verify Now
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700">
              <div className="flex-1 flex justify-between items-center">
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    Showing <span className="font-medium">{((currentPage - 1) * 10) + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(currentPage * 10, totalCerts)}</span> of{' '}
                    <span className="font-medium">{totalCerts}</span> certificates
                  </p>
                </div>
                <div>
                  <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                    <button
                      onClick={() => navigateToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className={`relative inline-flex items-center rounded-l-md px-2 py-2 ${
                        currentPage === 1
                          ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <span className="sr-only">Previous</span>
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                      </svg>
                    </button>
                    
                    {/* Page numbers */}
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      // Create a window of pages centered around the current page
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      const isActive = pageNum === currentPage;
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => navigateToPage(pageNum)}
                          className={`relative inline-flex items-center px-4 py-2 text-sm font-medium ${
                            isActive
                              ? 'z-10 bg-blue-600 text-white focus:z-20'
                              : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    
                    <button
                      onClick={() => navigateToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={`relative inline-flex items-center rounded-r-md px-2 py-2 ${
                        currentPage === totalPages
                          ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                          : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <span className="sr-only">Next</span>
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
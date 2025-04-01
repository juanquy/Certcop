import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Link from 'next/link';
import dbConnect from '@/lib/dbConnect';
import Certificate, { ICertificate } from '@/models/Certificate';
import CertificateList from '@/components/certificates/CertificateList';
import CertificateFilters from '@/components/certificates/CertificateFilters';

// Helper to format dates
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Function to calculate status based on expiry date
const calculateStatus = (validTo: Date): 'active' | 'expiring' | 'expired' => {
  const now = new Date();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(now.getDate() + 30);
  
  if (new Date(validTo) < now) {
    return 'expired';
  } else if (new Date(validTo) < thirtyDaysFromNow) {
    return 'expiring';
  } else {
    return 'active';
  }
};

export default async function CertificatesPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  const statusFilter = searchParams.status || 'all';
  const issuerFilter = searchParams.issuer || 'all';
  const searchQuery = searchParams.search || '';
  const sortBy = searchParams.sort || 'validTo';
  const sortDir = searchParams.dir || 'asc';
  const page = Number(searchParams.page) || 1;
  const limit = 10;
  
  await dbConnect();
  
  // Build the query based on filters
  const query: any = { createdBy: session.user.id };
  
  // Status filter
  if (statusFilter !== 'all') {
    if (statusFilter === 'expiring') {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      const now = new Date();
      query.validTo = { $gt: now, $lt: thirtyDaysFromNow };
    } else if (statusFilter === 'expired') {
      query.validTo = { $lt: new Date() };
    } else if (statusFilter === 'active') {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      query.validTo = { $gt: thirtyDaysFromNow };
    }
  }
  
  // Issuer filter
  if (issuerFilter !== 'all') {
    query.issuedBy = issuerFilter;
  }
  
  // Search query
  if (searchQuery) {
    query.$or = [
      { domain: { $regex: searchQuery, $options: 'i' } },
      { issuedBy: { $regex: searchQuery, $options: 'i' } },
      { name: { $regex: searchQuery, $options: 'i' } }
    ];
  }
  
  // Get total count for pagination
  const totalCerts = await Certificate.countDocuments(query);
  const totalPages = Math.ceil(totalCerts / limit);
  
  // Get certificates with pagination and sorting
  const certificates = await Certificate.find(query)
    .sort({ [sortBy as string]: sortDir === 'asc' ? 1 : -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  
  // Get unique issuers for filter dropdown
  const uniqueIssuers = await Certificate.distinct('issuedBy', { createdBy: session.user.id });
  
  // Format certificates for display
  const formattedCertificates = certificates.map((cert: any) => ({
    id: cert._id.toString(),
    domain: cert.domain,
    name: cert.name,
    issuer: cert.issuedBy,
    subject: cert.issuedTo,
    validFrom: formatDate(cert.validFrom),
    validTo: formatDate(cert.validTo),
    expires: new Date(cert.validTo),
    status: calculateStatus(cert.validTo),
    organization: cert.organization || 'N/A',
    fingerprint: cert.fingerprint || 'N/A',
    server: cert.server || 'N/A',
    source: cert.source || 'manual',
    lastChecked: formatDate(cert.updatedAt)
  }));
  
  return (
    <DashboardLayout 
      userName={session.user.name || 'User'}
      userId={session.user.id}
      userRole={session.user.role}
    >
      <div className="px-4 py-6 sm:px-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Certificate Management
          </h1>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/certificates/add"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              Add Certificate
            </Link>
            <Link
              href="/certificates/import"
              className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors text-sm font-medium"
            >
              Import Certificates
            </Link>
            <Link
              href="/certificates/monitor/run"
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
            >
              Run Scanner
            </Link>
          </div>
        </div>
        
        {/* Certificate Management Tabs */}
        <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
          <ul className="flex flex-wrap -mb-px text-sm font-medium text-center">
            <li className="mr-2">
              <Link
                href="/certificates"
                className={`inline-block p-4 border-b-2 rounded-t-lg ${
                  statusFilter === 'all' || !statusFilter
                    ? 'text-blue-600 border-blue-600 dark:text-blue-500 dark:border-blue-500'
                    : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300'
                }`}
              >
                All Certificates
              </Link>
            </li>
            <li className="mr-2">
              <Link
                href="/certificates?status=expiring"
                className={`inline-block p-4 border-b-2 rounded-t-lg ${
                  statusFilter === 'expiring'
                    ? 'text-blue-600 border-blue-600 dark:text-blue-500 dark:border-blue-500'
                    : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300'
                }`}
              >
                Expiring Soon
              </Link>
            </li>
            <li className="mr-2">
              <Link
                href="/certificates?status=active"
                className={`inline-block p-4 border-b-2 rounded-t-lg ${
                  statusFilter === 'active'
                    ? 'text-blue-600 border-blue-600 dark:text-blue-500 dark:border-blue-500'
                    : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300'
                }`}
              >
                Active
              </Link>
            </li>
            <li className="mr-2">
              <Link
                href="/certificates?status=expired"
                className={`inline-block p-4 border-b-2 rounded-t-lg ${
                  statusFilter === 'expired'
                    ? 'text-blue-600 border-blue-600 dark:text-blue-500 dark:border-blue-500'
                    : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300'
                }`}
              >
                Expired
              </Link>
            </li>
          </ul>
        </div>
        
        {/* Filters and Search */}
        <CertificateFilters 
          issuers={uniqueIssuers} 
          currentIssuer={issuerFilter as string} 
          searchQuery={searchQuery as string}
          sortBy={sortBy as string}
          sortDir={sortDir as string}
        />
        
        {/* Certificate List Component */}
        <CertificateList 
          certificates={formattedCertificates} 
          totalCerts={totalCerts}
          currentPage={page}
          totalPages={totalPages}
        />
      </div>
    </DashboardLayout>
  );
}
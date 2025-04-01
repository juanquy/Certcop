import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Link from 'next/link';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import { notFound } from 'next/navigation';

// Helper to format dates
const formatDate = (date: Date) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Calculate days until expiry
const daysUntilExpiry = (expiryDate: Date) => {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const diffTime = expiry.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

export default async function CertificateDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  await dbConnect();
  
  // Fetch the certificate
  const certificate = await Certificate.findOne({
    _id: params.id,
    createdBy: session.user.id,
  }).lean();
  
  // If certificate not found, return 404
  if (!certificate) {
    notFound();
  }
  
  // Calculate days until expiry
  const daysToExpiry = daysUntilExpiry(certificate.validTo);
  
  // Determine the status color
  let statusColor = 'green';
  if (daysToExpiry < 0) {
    statusColor = 'red';
  } else if (daysToExpiry < 30) {
    statusColor = 'yellow';
  }
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            {certificate.name}
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${statusColor}-100 text-${statusColor}-800 dark:bg-${statusColor}-900 dark:text-${statusColor}-200`}>
              {daysToExpiry < 0 
                ? 'Expired' 
                : daysToExpiry < 30 
                  ? 'Expiring Soon' 
                  : 'Active'}
            </span>
          </h1>
          <div className="flex space-x-3">
            <Link
              href={`/certificates/edit/${certificate._id}`}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              Edit
            </Link>
            <Link
              href={`/certificates/renew/${certificate._id}`}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              Renew
            </Link>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
              Certificate Information
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Details for {certificate.domain}
            </p>
          </div>
          
          <div className="px-4 py-5 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">General Information</h4>
                <div className="mt-3 space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Domain</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{certificate.domain}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Issued To</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{certificate.issuedTo}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Issued By</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{certificate.issuedBy}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Organization</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{certificate.organization || 'N/A'}</p>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Validity Period</h4>
                <div className="mt-3 space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Valid From</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formatDate(certificate.validFrom)}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Valid To</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{formatDate(certificate.validTo)}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Days Remaining</p>
                    <p className={`mt-1 text-sm font-semibold text-${statusColor}-600 dark:text-${statusColor}-400`}>
                      {daysToExpiry < 0 ? `Expired ${Math.abs(daysToExpiry)} days ago` : `${daysToExpiry} days`}
                    </p>
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Technical Details</h4>
                <div className="mt-3 space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Server</p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">{certificate.server || 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Fingerprint (SHA-1)</p>
                    <p className="mt-1 text-sm font-mono text-gray-900 dark:text-white break-all">
                      {certificate.fingerprint || 'N/A'}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Notification Settings</p>
                    <div className="mt-1 text-sm text-gray-900 dark:text-white">
                      <p>{certificate.notificationSettings.enableNotifications ? 'Enabled' : 'Disabled'}</p>
                      {certificate.notificationSettings.enableNotifications && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Notify {certificate.notificationSettings.notifyDaysBefore} days before expiry
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-8">
              <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">Certificate Content</h4>
              <div className="mt-2 p-4 bg-gray-50 dark:bg-gray-900 rounded-md overflow-auto">
                <pre className="text-xs font-mono text-gray-900 dark:text-gray-300 whitespace-pre-wrap">
                  {certificate.certificateContent}
                </pre>
              </div>
            </div>
          </div>
          
          <div className="px-4 py-4 sm:px-6 border-t border-gray-200 dark:border-gray-700 flex justify-between">
            <Link
              href="/certificates"
              className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
            >
              &larr; Back to Certificates
            </Link>
            
            <button
              className="text-sm font-medium text-red-600 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300"
              // In a real app, this would trigger a modal confirmation
            >
              Delete Certificate
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
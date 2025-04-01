import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import AnalyticsSummary from '@/components/dashboard/AnalyticsSummary';
import RecentActivity from '@/components/dashboard/RecentActivity';
import PlanUsage from '@/components/dashboard/PlanUsage';
import { CertificateStatusChart, CertificateTypeChart, ExpirationTimelineChart } from '@/components/dashboard/CertificateChart';
import Link from 'next/link';
import User from '@/models/User';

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

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  await dbConnect();
  
  // Get user data including subscription plan
  const userData = await User.findById(session.user.id).lean();
  const userPlan = userData?.plan || 'free';
  
  // Get certificate stats
  const totalCerts = await Certificate.countDocuments({ createdBy: session.user.id });
  
  // Get expiring certificates
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  const now = new Date();
  
  const expiringCerts = await Certificate.countDocuments({ 
    createdBy: session.user.id,
    validTo: { $gt: now, $lt: thirtyDaysFromNow }
  });
  
  // Get expired certificates
  const expiredCerts = await Certificate.countDocuments({
    createdBy: session.user.id,
    validTo: { $lt: now }
  });
  
  // Get recent certificates
  const recentCerts = await Certificate.find({ createdBy: session.user.id })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();
    
  const formattedCerts = recentCerts.map((cert: any) => ({
    id: cert._id.toString(),
    domain: cert.domain,
    name: cert.name,
    issuer: cert.issuedBy,
    validTo: formatDate(cert.validTo),
    status: calculateStatus(cert.validTo)
  }));
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          Welcome to your Dashboard, {session.user.name}
        </h1>
        
        {/* Analytics Summary */}
        <AnalyticsSummary />
        
        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Certificate Status</h3>
            <div className="h-72">
              <CertificateStatusChart />
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Certificate Types</h3>
            <div className="h-72">
              <CertificateTypeChart />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Expiration Timeline</h3>
            <div className="h-80">
              <ExpirationTimelineChart />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Certificates */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Recent Certificates</h2>
              <Link href="/certificates" className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500">
                View all →
              </Link>
            </div>
            <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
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
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {formattedCerts.length > 0 ? formattedCerts.map((cert) => (
                      <tr key={cert.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          {cert.domain}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {cert.issuer}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {cert.validTo}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            cert.status === 'active' 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : cert.status === 'expiring'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {cert.status === 'active' ? 'Active' : cert.status === 'expiring' ? 'Expiring Soon' : 'Expired'}
                          </span>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                          No certificates found. <Link href="/certificates/add" className="text-blue-600 dark:text-blue-400 hover:underline">Add your first certificate</Link>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          
          <div className="space-y-6">
            {/* Plan Usage */}
            <PlanUsage userPlan={userPlan} />
            
            {/* Recent Activity */}
            <RecentActivity />
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
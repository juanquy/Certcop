import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import SuperAdminDashboardContent from '@/components/dashboard/SuperAdminDashboardContent';

export default async function SuperAdminDashboardPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  // Restrict access to superadmin role
  if (session.user.role !== 'superadmin') {
    redirect('/dashboard');
  }
  
  return (
    <DashboardLayout userName={session.user.name || 'SuperAdmin'}>
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          SuperAdmin Dashboard
        </h1>
        
        <SuperAdminDashboardContent />
      </div>
    </DashboardLayout>
  );
}
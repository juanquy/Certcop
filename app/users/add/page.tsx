import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import AddUserForm from '@/components/users/AddUserForm';

export default async function AddUserPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  // This page should only be accessible to admins
  if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
    redirect('/dashboard');
  }
  
  return (
    <DashboardLayout userName={session.user.name || 'Admin'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Add New User
          </h1>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg p-6">
          <AddUserForm currentUserRole={session.user.role} />
        </div>
      </div>
    </DashboardLayout>
  );
}
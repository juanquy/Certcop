import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import Link from 'next/link';
import dbConnect from '@/lib/dbConnect';
import mongoose from 'mongoose';
import { notFound } from 'next/navigation';
import EditUserForm from '@/components/users/EditUserForm';

export default async function EditUserPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  // This page should only be accessible to admins
  if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
    redirect('/dashboard');
  }
  
  await dbConnect();
  
  // Get user from database
  const db = mongoose.connection.db;
  
  // Validate ID format
  if (!mongoose.Types.ObjectId.isValid(params.id)) {
    notFound();
  }
  
  const user = await db.collection('users').findOne({ 
    _id: new mongoose.Types.ObjectId(params.id) 
  });
  
  if (!user) {
    notFound();
  }
  
  // Determine if the current user can edit this user's role
  // Only superadmins can edit admin roles
  const canEditRole = session.user.role === 'superadmin' || user.role !== 'admin';
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Edit User: {user.firstName} {user.lastName}
          </h1>
          <Link
            href={`/users/${params.id}`}
            className="bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-white px-4 py-2 rounded-md hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Cancel
          </Link>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <EditUserForm 
            user={{
              id: user._id.toString(),
              firstName: user.firstName || '',
              lastName: user.lastName || '',
              email: user.email,
              role: user.role,
              isActive: user.isActive,
              organization: user.organization || ''
            }} 
            canEditRole={canEditRole}
            currentUserRole={session.user.role}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
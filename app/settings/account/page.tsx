import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import { redirect } from 'next/navigation';
import AccountSettingsForm from '@/components/settings/AccountSettingsForm';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

export default async function AccountSettingsPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  await dbConnect();
  
  // Get user data from the database
  const user = await User.findById(session.user.id).lean();
  
  if (!user) {
    throw new Error('User not found');
  }
  
  // Format user data for the form
  const userData = {
    id: user._id.toString(),
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    organization: user.organization || '',
    plan: user.plan || 'free', // Include the user's plan
  };
  
  return (
    <div className="container mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Account Settings</h1>
      </div>
      
      <AccountSettingsForm userData={userData} />
    </div>
  );
}
import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';

export default async function AccountSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  return (
    <DashboardLayout 
      userName={session.user.name || 'User'} 
      userId={session.user.id}
      userRole={session.user.role}
    >
      <div className="px-4 py-6 sm:px-0">
        {children}
      </div>
    </DashboardLayout>
  );
}
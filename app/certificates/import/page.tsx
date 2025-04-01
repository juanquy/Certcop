import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import ImportCertificatesForm from '@/components/certificates/ImportCertificatesForm';

export default async function ImportCertificatesPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Import Certificates
          </h1>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Import SSL/TLS certificates from a CSV file, a JSON file, or by pasting certificate data directly. The imported certificates will be added to your inventory.
          </p>
          
          <ImportCertificatesForm userId={session.user.id} />
        </div>
      </div>
    </DashboardLayout>
  );
}
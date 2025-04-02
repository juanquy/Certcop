import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import EditCertificateForm from '@/components/certificates/EditCertificateForm';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import { notFound } from 'next/navigation';

export default async function EditCertificatePage({ params }: { params: { id: string } }) {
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
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Edit Certificate
          </h1>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg p-6">
          <EditCertificateForm certificate={JSON.parse(JSON.stringify(certificate))} userId={session.user.id} />
        </div>
      </div>
    </DashboardLayout>
  );
}
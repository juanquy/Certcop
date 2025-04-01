import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../api/auth/[...nextauth]/options';
import DashboardLayout from '@/components/layout/DashboardLayout';
import CertificateScannerForm from '@/components/certificates/CertificateScannerForm';
import dbConnect from '@/lib/dbConnect';
import Agent from '@/models/Agent';

export default async function RunScannerPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }
  
  // Connect to the database
  await dbConnect();
  
  // Get the user's agents for the form
  const agents = await Agent.find({
    userId: session.user.id,
    status: 'active',
  }).lean();
  
  const formattedAgents = agents.map((agent: any) => ({
    id: agent._id.toString(),
    name: agent.name,
    location: agent.location || 'Unknown',
    lastSeen: agent.lastSeenAt ? new Date(agent.lastSeenAt).toLocaleDateString() : 'Never',
  }));
  
  return (
    <DashboardLayout userName={session.user.name || 'User'}>
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Certificate Scanner
          </h1>
        </div>
        
        <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            The certificate scanner checks domains for SSL/TLS certificates and automatically adds them to your inventory. You can scan a single domain, multiple domains, or use an agent to scan your internal network.
          </p>
          
          <CertificateScannerForm userId={session.user.id} agents={formattedAgents} />
        </div>
      </div>
    </DashboardLayout>
  );
}
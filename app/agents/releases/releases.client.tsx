'use client';

import ApiKeyManager from '@/components/agents/ApiKeyManager';

interface ApiKeyManagerClientProps {
  userRole: string;
  isAdmin: boolean;
}

export default function ApiKeyManagerClient({ userRole, isAdmin }: ApiKeyManagerClientProps) {
  return (
    <>
      <ApiKeyManager userRole={userRole} />
    </>
  );
}
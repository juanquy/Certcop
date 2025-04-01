'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// Dynamically import the client component with correct loading
const AgentBinaryUpload = dynamic(
  () => import('./AgentBinaryUpload').then(mod => ({ default: mod.default })),
  {
    ssr: false,
    loading: () => <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">Loading upload component...</div>
  }
);

export default function AgentBinaryUploadWrapper() {
  return <AgentBinaryUpload />;
}
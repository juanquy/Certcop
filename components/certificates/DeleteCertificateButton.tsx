'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface DeleteCertificateButtonProps {
  certificateId: string;
}

export default function DeleteCertificateButton({ certificateId }: DeleteCertificateButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  const handleDelete = async () => {
    if (isDeleting) return;
    
    try {
      setIsDeleting(true);
      
      const response = await fetch(`/api/certificates/${certificateId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete certificate');
      }
      
      // Redirect to certificates page
      router.push('/certificates');
      router.refresh();
      
    } catch (error) {
      console.error('Error deleting certificate:', error);
      alert('Failed to delete certificate. Please try again.');
      setIsDeleting(false);
      setShowConfirmation(false);
    }
  };
  
  if (showConfirmation) {
    return (
      <div className="inline-flex items-center space-x-2">
        <span className="text-sm text-gray-500 dark:text-gray-400">Are you sure?</span>
        <button
          onClick={handleDelete}
          disabled={isDeleting}
          className="text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
        >
          {isDeleting ? 'Deleting...' : 'Yes, Delete'}
        </button>
        <button
          onClick={() => setShowConfirmation(false)}
          disabled={isDeleting}
          className="text-sm font-medium text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    );
  }
  
  return (
    <button
      onClick={() => setShowConfirmation(true)}
      className="text-sm font-medium text-red-600 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300"
    >
      Delete Certificate
    </button>
  );
}
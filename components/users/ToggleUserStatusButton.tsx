'use client';

import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

interface ToggleUserStatusButtonProps {
  userId: string;
  isActive: boolean;
}

export default function ToggleUserStatusButton({ userId, isActive }: ToggleUserStatusButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleToggleStatus = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isActive: !isActive }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update user status');
      }

      toast.success(`User ${isActive ? 'disabled' : 'enabled'} successfully`);
      router.refresh(); // Refresh the page to show updated status
    } catch (err: any) {
      toast.error(err.message || 'An error occurred');
      console.error('User status toggle error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button 
      onClick={handleToggleStatus}
      disabled={isLoading}
      className={`px-4 py-2 text-sm font-medium text-white rounded-md ${
        isActive
          ? 'bg-red-600 hover:bg-red-700'
          : 'bg-green-600 hover:bg-green-700'
      } disabled:opacity-50`}
    >
      {isLoading 
        ? (isActive ? 'Disabling...' : 'Enabling...') 
        : (isActive ? 'Disable Account' : 'Enable Account')
      }
    </button>
  );
}
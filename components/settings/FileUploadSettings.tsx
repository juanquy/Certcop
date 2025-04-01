'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';

interface FileUploadSettingsProps {
  userRole: string;
}

export default function FileUploadSettings({ userRole }: FileUploadSettingsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [files, setFiles] = useState<{ [key: string]: File | null }>({
    logo: null,
    heroImage: null,
  });
  const [previews, setPreviews] = useState<{ [key: string]: string }>({
    logo: '/placeholder.png',
    heroImage: '/placeholder.png',
  });
  
  const fileInputRefs = {
    logo: useRef<HTMLInputElement>(null),
    heroImage: useRef<HTMLInputElement>(null),
  };

  // Only super admin can edit upload settings
  const isEditable = userRole === 'superadmin' || userRole === 'admin';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: string) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    const file = e.target.files[0];
    setFiles(prev => ({ ...prev, [fileType]: file }));
    
    // Preview the file
    const reader = new FileReader();
    reader.onload = () => {
      setPreviews(prev => ({ ...prev, [fileType]: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const uploadFile = async (fileType: string) => {
    const file = files[fileType];
    if (!file) {
      setUploadError(`No ${fileType} file selected`);
      return;
    }

    try {
      setIsLoading(true);
      setUploadSuccess(null);
      setUploadError(null);
      
      // Create FormData
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }
      
      const data = await response.json();
      setUploadSuccess(`${fileType === 'logo' ? 'Logo' : 'Hero image'} uploaded successfully!`);
      
      // Reset the file input
      if (fileInputRefs[fileType].current) {
        fileInputRefs[fileType].current.value = '';
      }
      
      // In a real app, here you would update your site settings with the new file path
      // For this example, we just set the success message
      console.log(`File uploaded to: ${data.filePath}`);
      
      // Create API endpoint to update the site settings
      const updateResponse = await fetch('/api/settings/website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          landingPage: {
            appearance: {
              [fileType === 'logo' ? 'logoUrl' : 'heroImageUrl']: `${data.filePath}?t=${Date.now()}`,
            },
          },
        }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update site settings with new image');
      }
      
      // Clean file path - save without query parameters to avoid issues
      const filePath = data.filePath.split('?')[0];
      
      // Make sure we store the clean path without cache busting parameters
      console.log(`Setting ${fileType === 'logo' ? 'logo' : 'hero image'} path to: ${filePath}`);
      
      const finalUpdateResponse = await fetch('/api/settings/website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          landingPage: {
            appearance: {
              [fileType === 'logo' ? 'logoUrl' : 'heroImageUrl']: filePath,
            },
          },
        }),
      });
      
      if (!finalUpdateResponse.ok) {
        console.warn('Failed to update image with cache busting, but upload was successful');
      }
      
      // Open the landing page in a new tab to verify the image is updated
      if (typeof window !== 'undefined') {
        // This will only run on the client side
        window.open('/', '_blank');
      }
      
    } catch (error) {
      console.error('Error uploading file:', error);
      setUploadError(`Error uploading file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6">
      <div className="px-4 py-5 sm:px-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          File Upload Settings {!isEditable && <span className="text-sm text-gray-500">(View Only)</span>}
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
          Upload and manage files for your website.
        </p>
      </div>

      {(uploadSuccess || uploadError) && (
        <div className={`px-4 py-3 ${uploadSuccess ? 'bg-green-50 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-50 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
          {uploadSuccess || uploadError}
        </div>
      )}

      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-5 sm:p-0">
        <dl className="sm:divide-y sm:divide-gray-200 dark:sm:divide-gray-700">
          {/* Logo Upload */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Website Logo
            </dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white sm:mt-0 sm:col-span-2">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                  <Image 
                    src={previews.logo} 
                    alt="Logo preview" 
                    width={80}
                    height={80}
                    className="object-contain"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    id="logo-upload"
                    ref={fileInputRefs.logo}
                    onChange={(e) => handleFileChange(e, 'logo')}
                    disabled={!isEditable || isLoading}
                    className="block w-full text-sm text-gray-500 dark:text-gray-400
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-medium
                      file:bg-blue-50 file:text-blue-700
                      dark:file:bg-blue-900 dark:file:text-blue-200
                      hover:file:bg-blue-100 dark:hover:file:bg-blue-800"
                    accept="image/*"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Recommended size: 200x60 pixels. PNG or SVG format preferred.
                  </p>
                  {isEditable && (
                    <button
                      type="button"
                      onClick={() => uploadFile('logo')}
                      disabled={!files.logo || isLoading}
                      className="mt-2 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      {isLoading ? 'Uploading...' : 'Upload Logo'}
                    </button>
                  )}
                </div>
              </div>
            </dd>
          </div>

          {/* Hero Image Upload */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Hero Image
            </dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white sm:mt-0 sm:col-span-2">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                  <Image 
                    src={previews.heroImage} 
                    alt="Hero image preview" 
                    width={80}
                    height={80}
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    id="hero-image-upload"
                    ref={fileInputRefs.heroImage}
                    onChange={(e) => handleFileChange(e, 'heroImage')}
                    disabled={!isEditable || isLoading}
                    className="block w-full text-sm text-gray-500 dark:text-gray-400
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-md file:border-0
                      file:text-sm file:font-medium
                      file:bg-blue-50 file:text-blue-700
                      dark:file:bg-blue-900 dark:file:text-blue-200
                      hover:file:bg-blue-100 dark:hover:file:bg-blue-800"
                    accept="image/*"
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Recommended size: 1200x600 pixels. High quality JPG or PNG.
                  </p>
                  {isEditable && (
                    <button
                      type="button"
                      onClick={() => uploadFile('heroImage')}
                      disabled={!files.heroImage || isLoading}
                      className="mt-2 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                    >
                      {isLoading ? 'Uploading...' : 'Upload Hero Image'}
                    </button>
                  )}
                </div>
              </div>
            </dd>
          </div>
          
          {/* Other upload options can be added here */}
        </dl>
      </div>
    </div>
  );
}
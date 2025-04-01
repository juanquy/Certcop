'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface ImportCertificatesFormProps {
  userId: string;
}

export default function ImportCertificatesForm({ userId }: ImportCertificatesFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    importType: 'file', // file, json, paste
    fileFormat: 'csv', // csv, json, pem
    uploadFile: null as File | null,
    jsonData: '',
    pastedData: '',
    tags: '',
    skipDuplicates: true,
  });
  
  // Handle form input changes
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checkbox = e.target as HTMLInputElement;
      setFormData({
        ...formData,
        [name]: checkbox.checked,
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };
  
  // Handle file input changes
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFormData({
        ...formData,
        uploadFile: e.target.files[0],
      });
    }
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setSuccessMessage('');
    
    try {
      // In a real application, this would submit to an API endpoint
      // Simulating a successful import
      setTimeout(() => {
        setSuccessMessage('Successfully imported 15 certificates. Redirecting to certificate list...');
        
        // Redirect to certificates page after a short delay
        setTimeout(() => {
          router.push('/certificates');
          router.refresh();
        }, 2000);
        
        setIsSubmitting(false);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An error occurred while importing certificates');
      setIsSubmitting(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Success and Error Messages */}
      {successMessage && (
        <div className="p-4 mb-4 text-sm text-green-700 bg-green-100 rounded-lg dark:bg-green-200 dark:text-green-800" role="alert">
          {successMessage}
        </div>
      )}
      
      {error && (
        <div className="p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg dark:bg-red-200 dark:text-red-800" role="alert">
          {error}
        </div>
      )}
      
      {/* Import Type Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Import Method
        </label>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center">
            <input
              type="radio"
              id="import-type-file"
              name="importType"
              value="file"
              checked={formData.importType === 'file'}
              onChange={handleChange}
              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="import-type-file" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Upload File
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="radio"
              id="import-type-json"
              name="importType"
              value="json"
              checked={formData.importType === 'json'}
              onChange={handleChange}
              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="import-type-json" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              JSON Data
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="radio"
              id="import-type-paste"
              name="importType"
              value="paste"
              checked={formData.importType === 'paste'}
              onChange={handleChange}
              className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="import-type-paste" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Paste Certificate Data
            </label>
          </div>
        </div>
      </div>
      
      {/* File Upload - show when importType is file */}
      {formData.importType === 'file' && (
        <div className="space-y-4">
          <div>
            <label htmlFor="fileFormat" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              File Format
            </label>
            <select
              id="fileFormat"
              name="fileFormat"
              value={formData.fileFormat}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
              <option value="pem">PEM</option>
            </select>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Select the format of your import file.
            </p>
          </div>
          
          <div>
            <label htmlFor="uploadFile" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Upload File
            </label>
            <input
              type="file"
              id="uploadFile"
              name="uploadFile"
              accept={
                formData.fileFormat === 'csv'
                  ? '.csv'
                  : formData.fileFormat === 'json'
                  ? '.json'
                  : '.pem,.crt,.cer'
              }
              onChange={handleFileChange}
              required={formData.importType === 'file'}
              className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:text-gray-400 dark:file:bg-gray-700 dark:file:text-gray-300"
            />
          </div>
        </div>
      )}
      
      {/* JSON Data - show when importType is json */}
      {formData.importType === 'json' && (
        <div>
          <label htmlFor="jsonData" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            JSON Data
          </label>
          <textarea
            id="jsonData"
            name="jsonData"
            rows={10}
            placeholder='[{"commonName": "example.com"}]'
            value={formData.jsonData}
            onChange={handleChange}
            required={formData.importType === 'json'}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white font-mono text-sm"
          />
        </div>
      )}
      
      {/* Pasted Certificate Data - show when importType is paste */}
      {formData.importType === 'paste' && (
        <div>
          <label htmlFor="pastedData" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Certificate Data
          </label>
          <textarea
            id="pastedData"
            name="pastedData"
            rows={10}
            placeholder="Paste PEM format certificate data here..."
            value={formData.pastedData}
            onChange={handleChange}
            required={formData.importType === 'paste'}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white font-mono text-sm"
          />
        </div>
      )}
      
      {/* Common Import Options */}
      <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div>
          <label htmlFor="tags" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Tags (Comma Separated)
          </label>
          <input
            type="text"
            id="tags"
            name="tags"
            placeholder="e.g. imported, production, external"
            value={formData.tags}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        <div className="flex items-start">
          <div className="flex items-center h-5">
            <input
              type="checkbox"
              id="skipDuplicates"
              name="skipDuplicates"
              checked={formData.skipDuplicates}
              onChange={handleChange}
              className="h-4 w-4 border-gray-300 rounded text-blue-600 focus:ring-blue-500"
            />
          </div>
          <div className="ml-3 text-sm">
            <label htmlFor="skipDuplicates" className="font-medium text-gray-700 dark:text-gray-300">
              Skip Duplicates
            </label>
          </div>
        </div>
      </div>
      
      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => router.push('/certificates')}
          className="mr-3 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Importing...' : 'Import Certificates'}
        </button>
      </div>
    </form>
  );
}
'use client';

import { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

export default function AgentBinaryUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState('linux-amd64');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [version, setVersion] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedFile) {
      toast.error('Please select a file to upload');
      return;
    }
    
    if (!version) {
      toast.error('Please enter a version number');
      return;
    }
    
    // Validate version format (Semantic Versioning)
    const versionRegex = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
    if (!versionRegex.test(version)) {
      toast.error('Please enter a valid semantic version (e.g., 1.0.0)');
      return;
    }
    
    setIsUploading(true);
    
    try {
      // First upload the binary file
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      const uploadResponse = await axios.post(
        `/api/agents/download/${selectedPlatform}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      
      if (uploadResponse.data.success) {
        // Then register the update
        const updateResponse = await axios.post('/api/agents/updates', {
          version,
          platform: selectedPlatform,
          binaryFile: uploadResponse.data.fileName,
          releaseNotes: document.getElementById('releaseNotes')?.value || '',
          mandatory: (document.getElementById('mandatory') as HTMLInputElement)?.checked || false
        });
        
        if (updateResponse.data.success) {
          toast.success('Agent binary uploaded and registered successfully');
          setSelectedFile(null);
          setVersion('');
          // Reset file input
          const fileInput = document.getElementById('fileInput') as HTMLInputElement;
          if (fileInput) {
            fileInput.value = '';
          }
        }
      }
    } catch (error) {
      console.error('Error uploading agent binary:', error);
      toast.error('Failed to upload agent binary');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg p-6">
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Upload Agent Binary</h3>
      
      <form onSubmit={handleUpload} className="space-y-4">
        <div>
          <label htmlFor="platform" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Platform
          </label>
          <select
            id="platform"
            value={selectedPlatform}
            onChange={(e) => setSelectedPlatform(e.target.value)}
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="linux-amd64">Linux (64-bit)</option>
            <option value="windows-amd64">Windows (64-bit)</option>
          </select>
        </div>
        
        <div>
          <label htmlFor="version" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Version
          </label>
          <input
            type="text"
            id="version"
            placeholder="1.0.0"
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            required
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Use semantic versioning (e.g., 1.0.0, 1.2.3)
          </p>
        </div>
        
        <div>
          <label htmlFor="fileInput" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Binary File
          </label>
          <input
            type="file"
            id="fileInput"
            onChange={handleFileChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            required
          />
          {selectedFile && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Selected file: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
            </p>
          )}
        </div>
        
        <div>
          <label htmlFor="releaseNotes" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Release Notes
          </label>
          <textarea
            id="releaseNotes"
            rows={3}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            placeholder="What's new in this version..."
          ></textarea>
        </div>
        
        <div className="flex items-center">
          <input
            id="mandatory"
            type="checkbox"
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600"
          />
          <label htmlFor="mandatory" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
            Mandatory Update (force all agents to update)
          </label>
        </div>
        
        <div>
          <button
            type="submit"
            disabled={isUploading}
            className={`inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
              isUploading ? 'opacity-75 cursor-not-allowed' : ''
            }`}
          >
            {isUploading ? 'Uploading...' : 'Upload Binary'}
          </button>
        </div>
      </form>
    </div>
  );
}
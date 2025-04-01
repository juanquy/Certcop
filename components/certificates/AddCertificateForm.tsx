'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface AddCertificateFormProps {
  userId: string;
}

export default function AddCertificateForm({ userId }: AddCertificateFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    commonName: '',
    altNames: '',
    issuer: '',
    serialNumber: '',
    validFrom: '',
    validTo: '',
    fingerprint: '',
    keySize: '',
    signatureAlgorithm: '',
    notes: '',
    tags: '',
  });
  
  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setSuccessMessage('');
    
    try {
      // Format the data for submission
      const certificateData = {
        ...formData,
        altNames: formData.altNames.split(',').map(name => name.trim()).filter(Boolean),
        tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
        keySize: formData.keySize ? parseInt(formData.keySize, 10) : undefined,
        userId,
        source: 'manual',
      };
      
      // Submit the data to the API
      const response = await fetch('/api/certificates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(certificateData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add certificate');
      }
      
      // Success
      setSuccessMessage('Certificate added successfully!');
      
      // Reset form
      setFormData({
        commonName: '',
        altNames: '',
        issuer: '',
        serialNumber: '',
        validFrom: '',
        validTo: '',
        fingerprint: '',
        keySize: '',
        signatureAlgorithm: '',
        notes: '',
        tags: '',
      });
      
      // Redirect to certificates page after a short delay
      setTimeout(() => {
        router.push('/certificates');
        router.refresh();
      }, 1500);
      
    } catch (err: any) {
      setError(err.message || 'An error occurred while adding the certificate');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Common SSL/TLS issuers for dropdown
  const commonIssuers = [
    "Let's Encrypt",
    "DigiCert",
    "Comodo/Sectigo",
    "GoDaddy",
    "GlobalSign",
    "Entrust",
    "Verisign",
    "Thawte",
    "RapidSSL",
    "Amazon",
    "Google Trust Services",
    "SSL.com",
    "Other"
  ];
  
  // Common signature algorithms
  const signatureAlgorithms = [
    "SHA256withRSA",
    "SHA384withRSA",
    "SHA512withRSA",
    "SHA256withECDSA",
    "SHA384withECDSA",
    "SHA512withECDSA",
    "Other"
  ];
  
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
      
      {/* Form Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Domain Name (Common Name) */}
        <div>
          <label htmlFor="commonName" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Domain Name (Common Name) <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            name="commonName"
            id="commonName"
            placeholder="example.com"
            value={formData.commonName}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Alternative Names */}
        <div>
          <label htmlFor="altNames" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Alternative Names (Comma Separated)
          </label>
          <input
            type="text"
            name="altNames"
            id="altNames"
            placeholder="www.example.com, api.example.com"
            value={formData.altNames}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Issuer */}
        <div>
          <label htmlFor="issuer" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Issuer <span className="text-red-600">*</span>
          </label>
          <select
            name="issuer"
            id="issuer"
            value={formData.issuer}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="">Select an issuer</option>
            {commonIssuers.map((issuer) => (
              <option key={issuer} value={issuer}>
                {issuer}
              </option>
            ))}
          </select>
        </div>
        
        {/* Serial Number */}
        <div>
          <label htmlFor="serialNumber" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Serial Number <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            name="serialNumber"
            id="serialNumber"
            placeholder="e.g. 03a1b2c..."
            value={formData.serialNumber}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Valid From */}
        <div>
          <label htmlFor="validFrom" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Valid From <span className="text-red-600">*</span>
          </label>
          <input
            type="date"
            name="validFrom"
            id="validFrom"
            value={formData.validFrom}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Valid To */}
        <div>
          <label htmlFor="validTo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Valid To <span className="text-red-600">*</span>
          </label>
          <input
            type="date"
            name="validTo"
            id="validTo"
            value={formData.validTo}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Fingerprint */}
        <div>
          <label htmlFor="fingerprint" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Fingerprint (SHA-1)
          </label>
          <input
            type="text"
            name="fingerprint"
            id="fingerprint"
            placeholder="e.g. 1a:2b:3c:..."
            value={formData.fingerprint}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Key Size */}
        <div>
          <label htmlFor="keySize" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Key Size (bits)
          </label>
          <input
            type="number"
            name="keySize"
            id="keySize"
            placeholder="e.g. 2048"
            value={formData.keySize}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Signature Algorithm */}
        <div>
          <label htmlFor="signatureAlgorithm" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Signature Algorithm
          </label>
          <select
            name="signatureAlgorithm"
            id="signatureAlgorithm"
            value={formData.signatureAlgorithm}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          >
            <option value="">Select an algorithm</option>
            {signatureAlgorithms.map((algo) => (
              <option key={algo} value={algo}>
                {algo}
              </option>
            ))}
          </select>
        </div>
        
        {/* Tags */}
        <div>
          <label htmlFor="tags" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Tags (Comma Separated)
          </label>
          <input
            type="text"
            name="tags"
            id="tags"
            placeholder="e.g. production, critical, ecommerce"
            value={formData.tags}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
      </div>
      
      {/* Notes */}
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Notes
        </label>
        <textarea
          name="notes"
          id="notes"
          rows={4}
          placeholder="Additional notes about this certificate"
          value={formData.notes}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
        />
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
          {isSubmitting ? 'Adding...' : 'Add Certificate'}
        </button>
      </div>
    </form>
  );
}
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface EditCertificateFormProps {
  certificate: any;
  userId: string;
}

export default function EditCertificateForm({ certificate, userId }: EditCertificateFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Format date for input field (YYYY-MM-DD)
  const formatDateForInput = (dateString: string) => {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  // Form state
  const [formData, setFormData] = useState({
    name: certificate.name || '',
    domain: certificate.domain || '',
    issuedBy: certificate.issuedBy || '',
    issuedTo: certificate.issuedTo || '',
    validFrom: formatDateForInput(certificate.validFrom),
    validTo: formatDateForInput(certificate.validTo),
    fingerprint: certificate.fingerprint || '',
    server: certificate.server || '',
    certificateContent: certificate.certificateContent || '',
    organization: certificate.organization || '',
    notificationSettings: {
      enableNotifications: certificate.notificationSettings?.enableNotifications ?? true,
      notifyDaysBefore: certificate.notificationSettings?.notifyDaysBefore ?? 30,
      notifyEmails: certificate.notificationSettings?.notifyEmails?.join(', ') || ''
    }
  });
  
  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Handle nested notification settings
    if (name.startsWith('notification.')) {
      const field = name.split('.')[1];
      setFormData({
        ...formData,
        notificationSettings: {
          ...formData.notificationSettings,
          [field]: value
        }
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };
  
  // Handle checkbox changes
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    
    if (name === 'notification.enableNotifications') {
      setFormData({
        ...formData,
        notificationSettings: {
          ...formData.notificationSettings,
          enableNotifications: checked
        }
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
      // Format the data for submission
      const notifyEmails = formData.notificationSettings.notifyEmails
        ? formData.notificationSettings.notifyEmails.split(',').map(email => email.trim()).filter(Boolean)
        : [];
      
      const certificateData = {
        ...formData,
        notificationSettings: {
          ...formData.notificationSettings,
          notifyEmails,
          notifyDaysBefore: parseInt(formData.notificationSettings.notifyDaysBefore.toString(), 10)
        },
        // Ensure dates are properly formatted
        validFrom: new Date(formData.validFrom).toISOString(),
        validTo: new Date(formData.validTo).toISOString(),
      };
      
      // Submit the data to the API
      const response = await fetch(`/api/certificates/${certificate._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(certificateData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update certificate');
      }
      
      // Success
      setSuccessMessage('Certificate updated successfully!');
      
      // Redirect to certificate view page after a short delay
      setTimeout(() => {
        router.push(`/certificates/view/${certificate._id}`);
        router.refresh();
      }, 1500);
      
    } catch (err: any) {
      setError(err.message || 'An error occurred while updating the certificate');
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
        {/* Certificate Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Certificate Name <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            name="name"
            id="name"
            placeholder="My Website Certificate"
            value={formData.name}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Domain */}
        <div>
          <label htmlFor="domain" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Domain <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            name="domain"
            id="domain"
            placeholder="example.com"
            value={formData.domain}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Issuer */}
        <div>
          <label htmlFor="issuedBy" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Issuer <span className="text-red-600">*</span>
          </label>
          <select
            name="issuedBy"
            id="issuedBy"
            value={formData.issuedBy}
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
        
        {/* Issued To */}
        <div>
          <label htmlFor="issuedTo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Issued To <span className="text-red-600">*</span>
          </label>
          <input
            type="text"
            name="issuedTo"
            id="issuedTo"
            placeholder="CN=example.com"
            value={formData.issuedTo}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Organization */}
        <div>
          <label htmlFor="organization" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Organization
          </label>
          <input
            type="text"
            name="organization"
            id="organization"
            placeholder="Your Organization"
            value={formData.organization}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
        </div>
        
        {/* Server */}
        <div>
          <label htmlFor="server" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            Server
          </label>
          <input
            type="text"
            name="server"
            id="server"
            placeholder="server hostname"
            value={formData.server}
            onChange={handleChange}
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
        
        {/* Notification Settings */}
        <div className="md:col-span-2 border p-4 rounded-md dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Notification Settings</h3>
          
          <div className="flex items-center mb-4">
            <input
              type="checkbox"
              id="notification.enableNotifications"
              name="notification.enableNotifications"
              checked={formData.notificationSettings.enableNotifications}
              onChange={handleCheckboxChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:border-gray-600"
            />
            <label htmlFor="notification.enableNotifications" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Enable Expiry Notifications
            </label>
          </div>
          
          {formData.notificationSettings.enableNotifications && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="notification.notifyDaysBefore" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notify Days Before Expiry
                </label>
                <input
                  type="number"
                  id="notification.notifyDaysBefore"
                  name="notification.notifyDaysBefore"
                  value={formData.notificationSettings.notifyDaysBefore}
                  onChange={handleChange}
                  min="1"
                  max="90"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              
              <div>
                <label htmlFor="notification.notifyEmails" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Additional Notification Emails (Comma Separated)
                </label>
                <input
                  type="text"
                  id="notification.notifyEmails"
                  name="notification.notifyEmails"
                  value={formData.notificationSettings.notifyEmails}
                  onChange={handleChange}
                  placeholder="email1@example.com, email2@example.com"
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Certificate Content */}
      <div>
        <label htmlFor="certificateContent" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Certificate Content <span className="text-red-600">*</span>
        </label>
        <textarea
          name="certificateContent"
          id="certificateContent"
          rows={8}
          value={formData.certificateContent}
          onChange={handleChange}
          required
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white font-mono text-sm"
        />
      </div>
      
      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => router.push(`/certificates/view/${certificate._id}`)}
          className="mr-3 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Updating...' : 'Update Certificate'}
        </button>
      </div>
    </form>
  );
}
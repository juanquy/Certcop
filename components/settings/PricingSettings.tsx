'use client';

import { useState } from 'react';

export default function PricingSettings({ userRole }: { userRole: string }) {
  const [pricingTiers, setPricingTiers] = useState([
    {
      id: 'free',
      name: 'Free',
      code: 'FREE',
      price: 0,
      annualDiscount: 0,
      billingCycle: 'Monthly',
      description: 'Basic certificate monitoring for small websites',
      certificateLimit: 3,
      userLimit: 1,
      serverLimit: 3,
      features: [
        { id: 'basic-monitoring', name: 'Basic monitoring', included: true },
        { id: 'email-alerts', name: 'Email alerts for expiration', included: true },
        { id: 'basic-dashboard', name: 'Basic dashboard', included: true },
        { id: 'automated-renewal', name: 'Automated certificate renewal', included: false },
        { id: 'api-access', name: 'API access', included: false },
        { id: 'certificate-inventory', name: 'Certificate inventory', included: false },
        { id: 'renewal-scheduling', name: 'Renewal scheduling', included: false },
        { id: 'priority-alerts', name: 'Priority email alerts', included: false },
        { id: 'priority-support', name: 'Priority support', included: false },
      ],
      isActive: true,
      isMostPopular: false,
    },
    {
      id: 'basic',
      name: 'Basic',
      code: 'BASIC',
      price: 9.99,
      annualDiscount: 10,
      billingCycle: 'Monthly/Yearly',
      description: 'Essential certificate management for growing websites',
      certificateLimit: 10,
      userLimit: 1,
      serverLimit: 5,
      features: [
        { id: 'basic-monitoring', name: 'Basic monitoring', included: true },
        { id: 'email-alerts', name: 'Email alerts for expiration', included: true },
        { id: 'basic-dashboard', name: 'Basic dashboard', included: true },
        { id: 'certificate-inventory', name: 'Certificate inventory', included: true },
        { id: 'automated-renewal', name: 'Automated certificate renewal', included: false },
        { id: 'api-access', name: 'API access', included: false },
        { id: 'renewal-scheduling', name: 'Renewal scheduling', included: false },
        { id: 'priority-alerts', name: 'Priority email alerts', included: false },
        { id: 'priority-support', name: 'Priority support', included: false },
      ],
      isActive: true,
      isMostPopular: false,
    },
    {
      id: 'pro',
      name: 'Professional',
      code: 'PRO',
      price: 19.99,
      annualDiscount: 15,
      billingCycle: 'Monthly/Yearly',
      description: 'Advanced certificate management for business websites',
      certificateLimit: 25,
      userLimit: 3,
      serverLimit: 15,
      features: [
        { id: 'basic-monitoring', name: 'Basic monitoring', included: true },
        { id: 'email-alerts', name: 'Email alerts for expiration', included: true },
        { id: 'basic-dashboard', name: 'Advanced dashboard', included: true },
        { id: 'certificate-inventory', name: 'Certificate inventory', included: true },
        { id: 'renewal-scheduling', name: 'Renewal scheduling', included: true },
        { id: 'automated-renewal', name: 'Automated certificate renewal', included: true },
        { id: 'api-access', name: 'API access', included: true },
        { id: 'priority-alerts', name: 'Priority email alerts', included: false },
        { id: 'priority-support', name: 'Priority support', included: false },
      ],
      isActive: true,
      isMostPopular: true,
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      code: 'ENTERPRISE',
      price: 49.99,
      annualDiscount: 20,
      billingCycle: 'Monthly/Yearly',
      description: 'Complete certificate management solution for organizations',
      certificateLimit: -1, // -1 for unlimited
      userLimit: 10,
      serverLimit: -1, // -1 for unlimited
      features: [
        { id: 'basic-monitoring', name: 'Basic monitoring', included: true },
        { id: 'email-alerts', name: 'Email alerts for expiration', included: true },
        { id: 'basic-dashboard', name: 'Advanced dashboard', included: true },
        { id: 'certificate-inventory', name: 'Certificate inventory', included: true },
        { id: 'renewal-scheduling', name: 'Renewal automation', included: true },
        { id: 'automated-renewal', name: 'Automated certificate renewal', included: true },
        { id: 'api-access', name: 'API access', included: true },
        { id: 'priority-alerts', name: 'Priority email alerts', included: true },
        { id: 'priority-support', name: 'Priority support', included: true },
      ],
      isActive: true,
      isMostPopular: false,
    },
  ]);

  const [activeTab, setActiveTab] = useState('free');
  
  // Only super admin can edit pricing
  const isEditable = userRole === 'superadmin';

  const handlePriceChange = (tierId: string, price: number) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, price } : tier
      )
    );
  };

  const handleDiscountChange = (tierId: string, discount: number) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, annualDiscount: discount } : tier
      )
    );
  };

  const handleFeatureToggle = (tierId: string, featureId: string) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => {
        if (tier.id === tierId) {
          return {
            ...tier,
            features: tier.features.map(feature => 
              feature.id === featureId 
                ? { ...feature, included: !feature.included } 
                : feature
            )
          };
        }
        return tier;
      })
    );
  };

  const handleCertificateLimitChange = (tierId: string, limit: number) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, certificateLimit: limit } : tier
      )
    );
  };
  
  const handleUserLimitChange = (tierId: string, limit: number) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, userLimit: limit } : tier
      )
    );
  };
  
  const handleServerLimitChange = (tierId: string, limit: number) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, serverLimit: limit } : tier
      )
    );
  };

  const handleMostPopularToggle = (tierId: string) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => ({
        ...tier,
        isMostPopular: tier.id === tierId
      }))
    );
  };

  const handleActiveToggle = (tierId: string) => {
    if (!isEditable) return;
    
    setPricingTiers(prevTiers => 
      prevTiers.map(tier => 
        tier.id === tierId ? { ...tier, isActive: !tier.isActive } : tier
      )
    );
  };

  // Add state for saving status
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  
  // Function to save pricing settings
  const savePricingSettings = async () => {
    if (!isEditable || isSaving) return;
    
    setIsSaving(true);
    setSaveStatus('idle');
    
    try {
      // Convert pricing tiers to the format expected by the API
      const plans = pricingTiers.filter(tier => tier.isActive).map(tier => {
        return {
          id: tier.id,
          name: tier.name,
          code: tier.code,
          price: `$${tier.price}`,
          billingCycle: tier.billingCycle,
          description: tier.description,
          yearlyDiscount: tier.annualDiscount,
          featured: tier.isMostPopular,
          features: tier.features
            .filter(feature => feature.included)
            .map(feature => feature.name),
          limits: {
            certificates: tier.certificateLimit,
            users: tier.userLimit,
            servers: tier.serverLimit,
            automatedRenewals: tier.features.find(f => f.id === 'automated-renewal')?.included || false,
            apiAccess: tier.features.find(f => f.id === 'api-access')?.included || false
          }
        };
      });
      
      // Prepare the data to send to the API
      const data = {
        pricingPage: {
          plans,
          discounts: {
            enableAnnualDiscount: true,
            annualDiscountPercentage: 20, // You could make this configurable as well
          }
        }
      };
      
      // Send the data to the API
      const response = await fetch('/api/settings/website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save pricing settings');
      }
      
      setSaveStatus('success');
      
      // Reset the status after 3 seconds
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    } catch (error) {
      console.error('Error saving pricing settings:', error);
      setSaveStatus('error');
      
      // Reset the status after 3 seconds
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6">
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          Pricing Settings {!isEditable && <span className="text-sm text-gray-500">(View Only)</span>}
        </h3>
        {isEditable && (
          <div className="flex items-center space-x-2">
            {saveStatus === 'success' && (
              <span className="text-green-500 text-sm">Settings saved successfully!</span>
            )}
            {saveStatus === 'error' && (
              <span className="text-red-500 text-sm">Error saving settings</span>
            )}
            <button
              type="button"
              onClick={savePricingSettings}
              disabled={isSaving}
              className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${
                isSaving 
                  ? 'bg-blue-400 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500'
              }`}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700">
        {/* Tier navigation tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex -mb-px">
            {pricingTiers.map((tier) => (
              <button
                key={tier.id}
                className={`px-4 py-2 font-medium text-sm border-b-2 ${
                  activeTab === tier.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 hover:border-gray-300 dark:hover:text-gray-300'
                }`}
                onClick={() => setActiveTab(tier.id)}
              >
                {tier.name} {tier.isMostPopular && '(Popular)'}
              </button>
            ))}
          </nav>
        </div>

        {/* Active tier settings */}
        {pricingTiers.map((tier) => (
          <div key={tier.id} className={`p-6 ${activeTab === tier.id ? '' : 'hidden'}`}>
            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
              {/* Basic settings */}
              <div className="sm:col-span-3">
                <label htmlFor={`tier-name-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Plan Name
                </label>
                <div className="mt-1">
                  <input
                    type="text"
                    name={`tier-name-${tier.id}`}
                    id={`tier-name-${tier.id}`}
                    value={tier.name}
                    onChange={(e) => setPricingTiers(prevTiers => 
                      prevTiers.map(t => t.id === tier.id ? { ...t, name: e.target.value } : t)
                    )}
                    disabled={!isEditable}
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`tier-price-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Monthly Price ($)
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    name={`tier-price-${tier.id}`}
                    id={`tier-price-${tier.id}`}
                    value={tier.price}
                    onChange={(e) => handlePriceChange(tier.id, Number(e.target.value))}
                    disabled={!isEditable}
                    min="0"
                    step="1"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`tier-discount-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Annual Discount (%)
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    name={`tier-discount-${tier.id}`}
                    id={`tier-discount-${tier.id}`}
                    value={tier.annualDiscount}
                    onChange={(e) => handleDiscountChange(tier.id, Number(e.target.value))}
                    disabled={!isEditable}
                    min="0"
                    max="100"
                    step="1"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`tier-limit-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Certificate Limit
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    name={`tier-limit-${tier.id}`}
                    id={`tier-limit-${tier.id}`}
                    value={tier.certificateLimit === -1 ? '' : tier.certificateLimit}
                    placeholder={tier.certificateLimit === -1 ? 'Unlimited' : ''}
                    onChange={(e) => handleCertificateLimitChange(tier.id, e.target.value ? Number(e.target.value) : -1)}
                    disabled={!isEditable}
                    min="-1"
                    step="1"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Use -1 for unlimited</p>
              </div>
              
              <div className="sm:col-span-2">
                <label htmlFor={`tier-user-limit-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  User Limit
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    name={`tier-user-limit-${tier.id}`}
                    id={`tier-user-limit-${tier.id}`}
                    value={tier.userLimit === -1 ? '' : tier.userLimit}
                    placeholder={tier.userLimit === -1 ? 'Unlimited' : ''}
                    onChange={(e) => handleUserLimitChange(tier.id, e.target.value ? Number(e.target.value) : -1)}
                    disabled={!isEditable}
                    min="-1"
                    step="1"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Use -1 for unlimited</p>
              </div>
              
              <div className="sm:col-span-2">
                <label htmlFor={`tier-server-limit-${tier.id}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Server Limit
                </label>
                <div className="mt-1">
                  <input
                    type="number"
                    name={`tier-server-limit-${tier.id}`}
                    id={`tier-server-limit-${tier.id}`}
                    value={tier.serverLimit === -1 ? '' : tier.serverLimit}
                    placeholder={tier.serverLimit === -1 ? 'Unlimited' : ''}
                    onChange={(e) => handleServerLimitChange(tier.id, e.target.value ? Number(e.target.value) : -1)}
                    disabled={!isEditable}
                    min="-1"
                    step="1"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Use -1 for unlimited</p>
              </div>

              <div className="sm:col-span-3 flex space-x-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name={`tier-active-${tier.id}`}
                    id={`tier-active-${tier.id}`}
                    checked={tier.isActive}
                    onChange={() => handleActiveToggle(tier.id)}
                    disabled={!isEditable}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor={`tier-active-${tier.id}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Active Tier
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name={`tier-popular-${tier.id}`}
                    id={`tier-popular-${tier.id}`}
                    checked={tier.isMostPopular}
                    onChange={() => handleMostPopularToggle(tier.id)}
                    disabled={!isEditable}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor={`tier-popular-${tier.id}`} className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Mark as Most Popular
                  </label>
                </div>
              </div>

              {/* Features */}
              <div className="sm:col-span-6">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Features</h4>
                <div className="border rounded-md border-gray-200 dark:border-gray-700 overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Feature
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Included
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {tier.features.map((feature) => (
                        <tr key={feature.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {feature.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            <input
                              type="checkbox"
                              checked={feature.included}
                              onChange={() => handleFeatureToggle(tier.id, feature.id)}
                              disabled={!isEditable}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Dialog, Transition } from '@headlessui/react';

type ModalType = 'landing' | 'pricing' | null;

export default function WebsiteBasicSettings() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'admin' || session?.user?.role === 'superadmin';
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Hero Section Settings
  const [heroTitle, setHeroTitle] = useState('Never Miss a Certificate Expiration Again');
  const [heroDescription, setHeroDescription] = useState('CertCop helps system administrators discover, monitor, and manage SSL/TLS certificates across all your servers - local and remote.');
  const [primaryButtonText, setPrimaryButtonText] = useState('Get Started');
  const [secondaryButtonText, setSecondaryButtonText] = useState('View Plans');
  
  // Color Settings
  const [primaryColor, setPrimaryColor] = useState('#2563eb');
  const [transparency, setTransparency] = useState(100);
  
  // Pricing Settings
  const [freePrice, setFreePrice] = useState('$0');
  const [basicPrice, setBasicPrice] = useState('$9.99');
  const [proPrice, setProPrice] = useState('$19.99');
  const [enterprisePrice, setEnterprisePrice] = useState('$49.99');
  const [annualDiscount, setAnnualDiscount] = useState(20);
  const [enableDiscount, setEnableDiscount] = useState(true);
  
  // Open modal
  const openModal = (type: ModalType) => {
    setModalType(type);
    setIsModalOpen(true);
  };
  
  // Close modal
  const closeModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setModalType(null), 200);
  };
  
  // Save changes
  const saveChanges = async () => {
    setIsSaving(true);
    
    try {
      // Prepare data for API
      const landingPageData = {
        hero: {
          title: heroTitle,
          description: heroDescription,
          ctaButtonText: primaryButtonText,
          secondaryButtonText: secondaryButtonText,
        },
        appearance: {
          primaryColor: primaryColor,
          transparency: transparency,
        },
      };
      
      const pricingPageData = {
        plans: [
          {
            id: 'free',
            name: 'Free',
            price: freePrice,
          },
          {
            id: 'basic',
            name: 'Basic',
            price: basicPrice,
          },
          {
            id: 'pro',
            name: 'Pro',
            price: proPrice,
          },
          {
            id: 'enterprise',
            name: 'Enterprise',
            price: enterprisePrice,
          },
        ],
        discounts: {
          enableAnnualDiscount: enableDiscount,
          annualDiscountPercentage: annualDiscount,
        },
      };
      
      // Send to API
      const response = await fetch('/api/settings/website', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          landingPage: landingPageData,
          pricingPage: pricingPageData,
        }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to save settings');
      }
      
      closeModal();
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Error saving settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Load settings from API
  useEffect(() => {
    if (isAdmin) {
      const fetchSettings = async () => {
        try {
          setIsLoading(true);
          const response = await fetch('/api/settings/website');
          
          if (!response.ok) {
            throw new Error('Failed to fetch website settings');
          }
          
          const data = await response.json();
          
          // Update landing page settings
          if (data.landingPage?.hero) {
            setHeroTitle(data.landingPage.hero.title || heroTitle);
            setHeroDescription(data.landingPage.hero.description || heroDescription);
            setPrimaryButtonText(data.landingPage.hero.ctaButtonText || primaryButtonText);
            setSecondaryButtonText(data.landingPage.hero.secondaryButtonText || secondaryButtonText);
          }
          
          if (data.landingPage?.appearance) {
            setPrimaryColor(data.landingPage.appearance.primaryColor || primaryColor);
            setTransparency(data.landingPage.appearance.transparency || transparency);
          }
          
          // Update pricing settings
          if (data.pricingPage?.plans) {
            const plans = data.pricingPage.plans;
            const freePlan = plans.find((p: any) => p.id === 'free');
            const basicPlan = plans.find((p: any) => p.id === 'basic');
            const proPlan = plans.find((p: any) => p.id === 'pro');
            const enterprisePlan = plans.find((p: any) => p.id === 'enterprise');
            
            if (freePlan) setFreePrice(freePlan.price || freePrice);
            if (basicPlan) setBasicPrice(basicPlan.price || basicPrice);
            if (proPlan) setProPrice(proPlan.price || proPrice);
            if (enterprisePlan) setEnterprisePrice(enterprisePlan.price || enterprisePrice);
          }
          
          if (data.pricingPage?.discounts) {
            setEnableDiscount(data.pricingPage.discounts.enableAnnualDiscount || enableDiscount);
            setAnnualDiscount(data.pricingPage.discounts.annualDiscountPercentage || annualDiscount);
          }
        } catch (error) {
          console.error('Error loading website settings:', error);
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchSettings();
    } else {
      setIsLoading(false);
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="text-center p-6 bg-red-50 dark:bg-red-900 rounded-lg shadow-md">
        <h3 className="text-lg font-medium text-red-800 dark:text-red-200">
          Access Denied
        </h3>
        <p className="mt-2 text-sm text-red-700 dark:text-red-300">
          You don't have permission to access this section. Please contact an administrator if you believe this is an error.
        </p>
      </div>
    );
  }
  
  if (isLoading) {
    return (
      <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-700 dark:text-gray-300">
          Loading website settings...
        </p>
      </div>
    );
  }
  
  return (
    <div>
      <div className="bg-white dark:bg-gray-800 shadow overflow-hidden rounded-lg">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
            Landing Page Customization (Admin Only)
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
            Customize the appearance of your public pages.
          </p>
        </div>
        
        <div className="p-6">
          <p className="mb-4 text-gray-700 dark:text-gray-300">
            As an administrator, you can customize:
          </p>
          
          <ul className="list-disc pl-5 space-y-2 text-gray-700 dark:text-gray-300">
            <li>Hero section text and call-to-action buttons</li>
            <li>Company branding including logo and color scheme</li>
            <li>Feature listings and descriptions</li>
            <li>Pricing plans and discount offers</li>
          </ul>
          
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Landing Page Section */}
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Landing Page</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Customize hero text, features, and appearance settings
              </p>
              <button 
                onClick={() => openModal('landing')}
                className="mt-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Edit Landing Page
              </button>
            </div>
            
            {/* Pricing Page Section */}
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-md">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">Pricing Plans</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Manage pricing tiers, features, and discount options
              </p>
              <button 
                onClick={() => openModal('pricing')}
                className="mt-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Edit Pricing Plans
              </button>
            </div>
          </div>
          
          <div className="mt-6 flex justify-end">
            <button 
              onClick={saveChanges}
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Save All Changes
            </button>
          </div>
        </div>
      </div>
      
      {/* Modal Dialogs */}
      <Transition show={isModalOpen} as={React.Fragment}>
        <Dialog 
          as="div" 
          className="fixed inset-0 z-10 overflow-y-auto"
          onClose={closeModal}
        >
          <div className="min-h-screen px-4 text-center">
            <Transition.Child
              as={React.Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <Dialog.Overlay className="fixed inset-0 bg-black bg-opacity-30" />
            </Transition.Child>
            
            {/* Center modal contents */}
            <span className="inline-block h-screen align-middle" aria-hidden="true">&#8203;</span>
            
            <Transition.Child
              as={React.Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <div className="inline-block w-full max-w-3xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white dark:bg-gray-800 shadow-xl rounded-2xl">
                {modalType === 'landing' ? (
                  <>
                    <Dialog.Title 
                      as="h3" 
                      className="text-lg font-medium leading-6 text-gray-900 dark:text-white"
                    >
                      Edit Landing Page Settings
                    </Dialog.Title>
                    
                    <div className="mt-4 space-y-6">
                      {/* Hero Section */}
                      <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-3">Hero Section</h4>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Title
                            </label>
                            <textarea
                              rows={2}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                              value={heroTitle}
                              onChange={(e) => setHeroTitle(e.target.value)}
                            />
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Description
                            </label>
                            <textarea
                              rows={3}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                              value={heroDescription}
                              onChange={(e) => setHeroDescription(e.target.value)}
                            />
                          </div>
                          
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Primary Button Text
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={primaryButtonText}
                                onChange={(e) => setPrimaryButtonText(e.target.value)}
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Secondary Button Text
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={secondaryButtonText}
                                onChange={(e) => setSecondaryButtonText(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Appearance Settings */}
                      <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-3">Appearance</h4>
                        
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Primary Color
                            </label>
                            <div className="flex items-center">
                              <input
                                type="color"
                                className="w-10 h-10 rounded-md border border-gray-300 shadow-sm"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                              />
                              <input
                                type="text"
                                className="ml-2 flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                              />
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Transparency ({transparency}%)
                            </label>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              step="5"
                              className="w-full"
                              value={transparency}
                              onChange={(e) => setTransparency(parseInt(e.target.value))}
                            />
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Logo Image
                            </label>
                            <div className="mt-1 flex items-center">
                              <button
                                type="button"
                                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Upload Logo
                              </button>
                              <span className="ml-3 text-sm text-gray-500 dark:text-gray-400">
                                Recommended size: 200x50px
                              </span>
                            </div>
                          </div>
                          
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                              Hero Image
                            </label>
                            <div className="mt-1 flex items-center">
                              <button
                                type="button"
                                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Upload Image
                              </button>
                              <span className="ml-3 text-sm text-gray-500 dark:text-gray-400">
                                Recommended size: 800x600px
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                ) : modalType === 'pricing' ? (
                  <>
                    <Dialog.Title 
                      as="h3" 
                      className="text-lg font-medium leading-6 text-gray-900 dark:text-white"
                    >
                      Edit Pricing Plans
                    </Dialog.Title>
                    
                    <div className="mt-4 space-y-6">
                      {/* Plans Grid */}
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {/* Free Plan */}
                        <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Free Plan</h4>
                          
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Price
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={freePrice}
                                onChange={(e) => setFreePrice(e.target.value)}
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Features
                              </label>
                              <div className="space-y-2">
                                <div className="flex items-center">
                                  <input
                                    type="text"
                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                    defaultValue="Up to 3 certificates"
                                  />
                                </div>
                                <div className="flex items-center">
                                  <input
                                    type="text"
                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                    defaultValue="Basic monitoring"
                                  />
                                </div>
                                <div className="flex items-center">
                                  <input
                                    type="text"
                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                    defaultValue="Email alerts for expiration"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Basic Plan */}
                        <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Basic Plan</h4>
                          
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Price
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={basicPrice}
                                onChange={(e) => setBasicPrice(e.target.value)}
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Features
                              </label>
                              <div className="space-y-2">
                                <div className="flex items-center">
                                  <input
                                    type="text"
                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                    defaultValue="Up to 10 certificates"
                                  />
                                </div>
                                <div className="flex items-center">
                                  <input
                                    type="text"
                                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                    defaultValue="Enhanced monitoring"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Pro Plan */}
                        <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Pro Plan</h4>
                          
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Price
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={proPrice}
                                onChange={(e) => setProPrice(e.target.value)}
                              />
                            </div>
                            
                            <div className="flex items-start">
                              <div className="flex items-center h-5">
                                <input
                                  id="featured"
                                  name="featured"
                                  type="checkbox"
                                  defaultChecked={true}
                                  className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                                />
                              </div>
                              <div className="ml-3 text-sm">
                                <label htmlFor="featured" className="font-medium text-gray-700 dark:text-gray-300">Featured Plan</label>
                                <p className="text-gray-500 dark:text-gray-400">Highlight this plan on the pricing page</p>
                              </div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Enterprise Plan */}
                        <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Enterprise Plan</h4>
                          
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Price
                              </label>
                              <input
                                type="text"
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                value={enterprisePrice}
                                onChange={(e) => setEnterprisePrice(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Discount Settings */}
                      <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                        <h4 className="font-medium text-gray-900 dark:text-white mb-3">Discount Settings</h4>
                        
                        <div className="space-y-4">
                          <div className="flex items-start">
                            <div className="flex items-center h-5">
                              <input
                                id="enableDiscount"
                                name="enableDiscount"
                                type="checkbox"
                                checked={enableDiscount}
                                onChange={(e) => setEnableDiscount(e.target.checked)}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                              />
                            </div>
                            <div className="ml-3 text-sm">
                              <label htmlFor="enableDiscount" className="font-medium text-gray-700 dark:text-gray-300">
                                Enable Annual Discount
                              </label>
                              <p className="text-gray-500 dark:text-gray-400">
                                Offer a discount for annual billing
                              </p>
                            </div>
                          </div>
                          
                          {enableDiscount && (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Discount Percentage
                              </label>
                              <div className="flex items-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:text-white"
                                  value={annualDiscount}
                                  onChange={(e) => setAnnualDiscount(parseInt(e.target.value))}
                                />
                                <span className="ml-2 text-gray-700 dark:text-gray-300">%</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                ) : null}
                
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    className="inline-flex justify-center px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={closeModal}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="inline-flex justify-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    onClick={saveChanges}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
}
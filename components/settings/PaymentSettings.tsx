'use client';

import { useState, useEffect } from 'react';

export default function PaymentSettings({ userRole }: { userRole: string }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
  const [testMessage, setTestMessage] = useState<{type: 'success' | 'error', text: string, details?: string} | null>(null);
  
  const [paypalSettings, setPaypalSettings] = useState({
    enabled: false,
    mode: 'sandbox', // 'sandbox' or 'live'
    credentials: {
      clientId: '',
      clientSecret: '',
      webhookId: '',
    },
    config: {
      autoCapture: true,
      supportSubscriptions: true,
      supportRefunds: true,
      buttonColor: 'blue',
      buttonShape: 'rect', // 'rect' or 'pill'
      buttonLabel: 'paypal', // 'paypal', 'checkout', 'buynow', 'pay'
    }
  });

  const [stripeSettings, setStripeSettings] = useState({
    enabled: false,
    mode: 'test', // 'test' or 'live'
    credentials: {
      publishableKey: '',
      secretKey: '',
      webhookSecret: '',
    },
    config: {
      supportSubscriptions: true,
      autoCapture: true,
    }
  });

  // Only super admin can edit payment settings
  const isEditable = userRole === 'superadmin';

  // Load payment settings from API
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setIsLoading(true);
        setSaveMessage(null);
        setTestMessage(null);
        
        const response = await fetch('/api/settings/payment');
        
        if (!response.ok) {
          throw new Error('Failed to fetch payment settings');
        }
        
        const data = await response.json();
        
        if (data.paypal) {
          // Process PayPal settings with mode-specific credentials
          const paypal = {...data.paypal};
          
          // If we have mode-specific credentials, use those for the current mode
          if (paypal.credentials?.sandbox || paypal.credentials?.live) {
            const currentMode = paypal.mode || 'sandbox';
            const modeCredentials = paypal.credentials[currentMode] || {};
            
            // Update credentials for the current UI display
            paypal.credentials = {
              ...paypal.credentials,
              clientId: modeCredentials.clientId || paypal.credentials.clientId || '',
              clientSecret: modeCredentials.clientSecret || paypal.credentials.clientSecret || '',
              webhookId: modeCredentials.webhookId || paypal.credentials.webhookId || '',
            };
          }
          
          setPaypalSettings(paypal);
        }
        
        if (data.stripe) {
          setStripeSettings(data.stripe);
        }
      } catch (error) {
        console.error('Error loading payment settings:', error);
        setSaveMessage({
          type: 'error',
          text: 'Failed to load payment settings. Please try again.'
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchSettings();
  }, []);

  // Save payment settings to API
  const handleSaveSettings = async (skipWebhookValidation = false) => {
    if (!isEditable) return;
    
    try {
      setIsSaving(true);
      setSaveMessage(null);
      
      console.log('Saving payment settings:', {
        paypal: paypalSettings,
        stripe: stripeSettings
      });
      
      const url = skipWebhookValidation 
        ? '/api/settings/payment?skip_webhook_validation=true'
        : '/api/settings/payment';
      
      // Create a simplified version with only the required fields
      const simplifiedPaypal = {
        type: 'paypal',
        name: 'PayPal',
        enabled: paypalSettings.enabled,
        mode: paypalSettings.mode,
        credentials: {
          clientId: paypalSettings.credentials?.clientId || '',
          clientSecret: paypalSettings.credentials?.clientSecret || '',
          webhookId: paypalSettings.credentials?.webhookId || '',
        },
        config: {
          autoCapture: paypalSettings.config?.autoCapture || false,
          supportSubscriptions: paypalSettings.config?.supportSubscriptions || false,
          supportRefunds: paypalSettings.config?.supportRefunds || false,
          buttonColor: paypalSettings.config?.buttonColor || 'blue',
          buttonShape: paypalSettings.config?.buttonShape || 'rect',
          buttonLabel: paypalSettings.config?.buttonLabel || 'paypal',
        },
      };
      
      const simplifiedStripe = {
        type: 'stripe',
        name: 'Stripe',
        enabled: stripeSettings.enabled,
        mode: stripeSettings.mode,
        credentials: {
          publishableKey: stripeSettings.credentials?.publishableKey || '',
          secretKey: stripeSettings.credentials?.secretKey || '',
          webhookSecret: stripeSettings.credentials?.webhookSecret || '',
        },
        config: {
          autoCapture: stripeSettings.config?.autoCapture || false,
          supportSubscriptions: stripeSettings.config?.supportSubscriptions || false,
        },
      };
      
      console.log('Sending payment settings request with data:', {
        paypal: {
          ...simplifiedPaypal,
          credentials: {
            clientId: simplifiedPaypal.credentials.clientId ? '(set)' : '(empty)',
            clientSecret: simplifiedPaypal.credentials.clientSecret ? '(set)' : '(empty)',
            webhookId: simplifiedPaypal.credentials.webhookId ? '(set)' : '(empty)'
          }
        },
        stripe: {
          ...simplifiedStripe,
          credentials: {
            publishableKey: simplifiedStripe.credentials.publishableKey ? '(set)' : '(empty)',
            secretKey: simplifiedStripe.credentials.secretKey ? '(set)' : '(empty)',
            webhookSecret: simplifiedStripe.credentials.webhookSecret ? '(set)' : '(empty)'
          }
        }
      });
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paypal: simplifiedPaypal,
          stripe: simplifiedStripe,
        }),
      });
      
      // Detailed logging of response
      console.log('Save settings response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response text:', errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          console.error('Failed to parse error response as JSON:', e);
          throw new Error(`Failed to save settings: ${response.status} ${response.statusText}`);
        }
        
        throw new Error(errorData.error || 'Failed to save settings');
      }
      
      const data = await response.json();
      console.log('Save settings success response:', data);
      
      setSaveMessage({
        type: 'success',
        text: data.message || 'Payment settings saved successfully!'
      });
    } catch (error) {
      console.error('Error saving payment settings:', error);
      setSaveMessage({
        type: 'error',
        text: `Error saving settings: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePaypalToggle = () => {
    if (!isEditable) return;
    setPaypalSettings({
      ...paypalSettings,
      enabled: !paypalSettings.enabled
    });
  };

  const handlePaypalModeChange = (mode: string) => {
    if (!isEditable) return;
    setTestMessage(null); // Clear test message when mode changes
    
    // Determine the credentials to use for the selected mode
    let modeCredentials = { clientId: '', clientSecret: '', webhookId: '' };
    
    // If we have mode-specific credentials stored, use those
    if (paypalSettings.credentials?.[mode]) {
      modeCredentials = {
        clientId: paypalSettings.credentials[mode].clientId || '',
        clientSecret: paypalSettings.credentials[mode].clientSecret || '',
        webhookId: paypalSettings.credentials[mode].webhookId || ''
      };
    }
    
    // Update the payment settings with the selected mode and its credentials
    setPaypalSettings({
      ...paypalSettings,
      mode: mode as 'sandbox' | 'live',
      credentials: {
        ...paypalSettings.credentials,
        clientId: modeCredentials.clientId,
        clientSecret: modeCredentials.clientSecret,
        webhookId: modeCredentials.webhookId
      }
    });
  };

  const handleStripeToggle = () => {
    if (!isEditable) return;
    setTestMessage(null); // Clear test message when toggling
    setStripeSettings({
      ...stripeSettings,
      enabled: !stripeSettings.enabled
    });
  };

  const handleStripeModeChange = (mode: string) => {
    if (!isEditable) return;
    setTestMessage(null); // Clear test message when mode changes
    setStripeSettings({
      ...stripeSettings,
      mode: mode as 'test' | 'live'
    });
  };

  // Handle testing PayPal connection
  const handleTestPaypalConnection = async (skipWebhookValidation = false) => {
    if (!isEditable || !paypalSettings.credentials?.clientId || !paypalSettings.credentials?.clientSecret) {
      return;
    }
    
    try {
      setIsTesting(true);
      setTestMessage(null);
      
      const url = skipWebhookValidation 
        ? '/api/settings/payment/test?skip_webhook_validation=true'
        : '/api/settings/payment/test';
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider: 'paypal',
          mode: paypalSettings.mode,
          credentials: {
            clientId: paypalSettings.credentials.clientId,
            clientSecret: paypalSettings.credentials.clientSecret,
            webhookId: paypalSettings.credentials.webhookId,
          },
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setTestMessage({
          type: 'success',
          text: data.message || 'Connection successful!'
        });
      } else {
        setTestMessage({
          type: 'error',
          text: data.error || 'Connection test failed. Please check your credentials.',
          details: data.details
        });
      }
    } catch (error) {
      console.error('Error testing PayPal connection:', error);
      setTestMessage({
        type: 'error',
        text: `Connection test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    } finally {
      setIsTesting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="text-center p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-700 dark:text-gray-300">
          Loading payment settings...
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow overflow-hidden sm:rounded-lg mb-6">
      {saveMessage && (
        <div className={`px-4 py-3 ${saveMessage.type === 'success' ? 'bg-green-50 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-50 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
          {saveMessage.text}
        </div>
      )}
      <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
        <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">
          Payment Integration Settings {!isEditable && <span className="text-sm text-gray-500">(View Only)</span>}
        </h3>
        {isEditable && (
          <div className="flex space-x-2">
            {paypalSettings.credentials?.webhookId && (
              <button
                type="button"
                onClick={() => handleSaveSettings(true)}
                disabled={isSaving}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
                title="Save settings without webhook validation (use this if you're having webhook validation issues)"
              >
                {isSaving ? 'Saving...' : 'Save (Skip Webhook Check)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSaveSettings(false)}
              disabled={isSaving}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-5 sm:p-0">
        <dl className="sm:divide-y sm:divide-gray-200 dark:sm:divide-gray-700">
          {/* PayPal Integration */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
              PayPal Integration
            </dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white sm:mt-0 sm:col-span-2">
              <div className="flex items-start mb-4">
                <div className="flex items-center h-5">
                  <input
                    id="paypal-enabled"
                    name="paypal-enabled"
                    type="checkbox"
                    checked={paypalSettings.enabled}
                    onChange={handlePaypalToggle}
                    disabled={!isEditable}
                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="paypal-enabled" className="font-medium text-gray-700 dark:text-gray-300">
                    Enable PayPal Integration
                  </label>
                  <p className="text-gray-500 dark:text-gray-400">
                    Allow users to pay through PayPal for service upgrades and renewals.
                  </p>
                </div>
              </div>

              {paypalSettings.enabled && (
                <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-4">
                  <div>
                    <label htmlFor="paypal-mode" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      PayPal Mode
                    </label>
                    <select
                      id="paypal-mode"
                      name="paypal-mode"
                      value={paypalSettings.mode}
                      onChange={(e) => handlePaypalModeChange(e.target.value)}
                      disabled={!isEditable}
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                      <option value="sandbox">Sandbox (Testing)</option>
                      <option value="live">Live (Production)</option>
                    </select>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Use Sandbox mode for testing, switch to Live mode for real transactions.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="paypal-client-id" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Client ID
                      </label>
                      <input
                        type="text"
                        name="paypal-client-id"
                        id="paypal-client-id"
                        value={paypalSettings.credentials?.clientId || ''}
                        onChange={(e) => setPaypalSettings({ 
                          ...paypalSettings, 
                          credentials: { 
                            ...paypalSettings.credentials, 
                            clientId: e.target.value 
                          } 
                        })}
                        disabled={!isEditable}
                        className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>

                    <div>
                      <label htmlFor="paypal-client-secret" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Client Secret
                      </label>
                      <input
                        type="password"
                        name="paypal-client-secret"
                        id="paypal-client-secret"
                        value={paypalSettings.credentials?.clientSecret || ''}
                        onChange={(e) => setPaypalSettings({ 
                          ...paypalSettings, 
                          credentials: { 
                            ...paypalSettings.credentials, 
                            clientSecret: e.target.value 
                          } 
                        })}
                        disabled={!isEditable}
                        className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="paypal-webhook-id" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Webhook ID
                    </label>
                    <div className="flex">
                      <input
                        type="text"
                        name="paypal-webhook-id"
                        id="paypal-webhook-id"
                        value={paypalSettings.credentials?.webhookId || ''}
                        onChange={(e) => setPaypalSettings({ 
                          ...paypalSettings, 
                          credentials: { 
                            ...paypalSettings.credentials, 
                            webhookId: e.target.value.trim() // Always trim the webhook ID to prevent whitespace issues
                          } 
                        })}
                        disabled={!isEditable}
                        className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Enter the Webhook ID from PayPal"
                      />
                      {isEditable && (
                        <div className="flex">
                          <a 
                            href="/api/webhooks/paypal/verify" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="mt-1 ml-2 inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                            title="Verify webhook configuration"
                          >
                            Verify
                          </a>
                          
                          <a 
                            href="/api/webhooks/paypal/debug" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="mt-1 ml-2 inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
                            title="Debug webhook configuration"
                          >
                            Debug
                          </a>
                          
                          <button 
                            type="button"
                            onClick={() => handleTestPaypalConnection(true)}
                            className="mt-1 ml-2 inline-flex items-center px-3 py-2 border border-yellow-300 shadow-sm text-sm font-medium rounded-md text-gray-800 bg-yellow-100 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
                            title="Test PayPal credential retrieval"
                          >
                            Test Creds
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      Be extremely careful with the Webhook ID format. It must match exactly what PayPal provides.
                      IDs typically look like: <span className="font-mono">0JA166513A139622E</span> or <span className="font-mono">51D9834359425310W</span>
                    </p>
                    <div className="mt-2 bg-gray-50 dark:bg-gray-700 p-3 rounded-md border border-gray-200 dark:border-gray-600">
                      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        PayPal Webhook Configuration
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        To receive PayPal event notifications, you need to set up a webhook:
                      </p>
                      
                      <div className="mt-2 mb-4">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Option 1: Automatic Setup (Recommended)</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                          Let CertCop create the webhook automatically in your PayPal account:
                        </p>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!isEditable) return;
                            
                            try {
                              setIsTesting(true);
                              setSaveMessage({
                                type: 'info',
                                text: 'Creating webhook in PayPal...'
                              });
                              
                              const response = await fetch('/api/webhooks/paypal/create', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json'
                                }
                              });
                              
                              const data = await response.json();
                              console.log("Webhook creation response:", data);
                              
                              if (response.ok && data.success) {
                                // Update the webhook ID in our local state
                                setPaypalSettings({
                                  ...paypalSettings,
                                  credentials: {
                                    ...paypalSettings.credentials,
                                    webhookId: data.webhook_id
                                  }
                                });
                                
                                setSaveMessage({
                                  type: 'success',
                                  text: `Webhook ${data.action === 'created' ? 'created' : 'updated'} successfully! The Webhook ID has been automatically filled in.`
                                });
                                
                                // Save the settings automatically
                                await handleSaveSettings(true);
                              } else {
                                setSaveMessage({
                                  type: 'error',
                                  text: data.error || 'Failed to create webhook. Try manual setup instead.'
                                });
                                
                                // If there's detailed error information, show it
                                if (data.details) {
                                  console.error("Webhook creation error details:", data.details);
                                  if (data.details.name === 'INVALID_RESOURCE_ID') {
                                    setSaveMessage({
                                      type: 'error',
                                      text: `Invalid webhook configuration. PayPal API error: ${data.details.message}`
                                    });
                                  } else if (data.details.name === 'PERMISSION_DENIED') {
                                    setSaveMessage({
                                      type: 'error',
                                      text: 'Permission denied by PayPal. Make sure your API credentials have webhook management permissions.'
                                    });
                                  }
                                }
                              }
                            } catch (error) {
                              console.error('Error creating webhook:', error);
                              setSaveMessage({
                                type: 'error',
                                text: 'Failed to create webhook. Try manual setup instead.'
                              });
                            } finally {
                              setIsTesting(false);
                            }
                          }}
                          disabled={isSaving || isTesting || !paypalSettings.credentials?.clientId || !paypalSettings.credentials?.clientSecret}
                          className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                        >
                          {isTesting ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Creating...
                            </>
                          ) : "Create/Update Webhook Automatically"}
                        </button>
                      </div>
                      
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Option 2: Manual Setup</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                          Set up the webhook manually in the PayPal Developer Dashboard:
                        </p>
                        <ol className="list-decimal list-inside text-xs text-gray-500 dark:text-gray-400 space-y-1 ml-1">
                          <li>Go to the <a href="https://developer.paypal.com/dashboard/applications/live" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 dark:text-blue-400">PayPal Developer Dashboard</a></li>
                          <li>Select your app and go to "Webhooks" section</li>
                          <li>Add a new webhook with the following URL:</li>
                        </ol>
                        <div className="mt-2 flex items-center">
                          <code className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded font-mono flex-grow truncate">
                            {process.env.NODE_ENV === 'production' 
                              ? 'https://certcop.freshbeats.ai/api/webhooks/paypal'
                              : (typeof window !== 'undefined' 
                                  ? `${window.location.origin}/api/webhooks/paypal` 
                                  : 'http://localhost:3000/api/webhooks/paypal')}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              const url = process.env.NODE_ENV === 'production'
                                ? 'https://certcop.freshbeats.ai/api/webhooks/paypal'
                                : (typeof window !== 'undefined' 
                                    ? `${window.location.origin}/api/webhooks/paypal` 
                                    : 'http://localhost:3000/api/webhooks/paypal');
                              navigator.clipboard.writeText(url);
                            }}
                            className="ml-2 p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                            title="Copy to clipboard"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                            </svg>
                          </button>
                        </div>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                          Subscribe to these event types: <span className="font-mono text-xs">PAYMENT.SALE.COMPLETED</span>, <span className="font-mono text-xs">PAYMENT.SUBSCRIPTION.CREATED</span>, <span className="font-mono text-xs">BILLING.SUBSCRIPTION.CANCELLED</span>
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          After creating the webhook, copy the Webhook ID provided by PayPal and paste it in the field above.
                        </p>
                      </div>
                      <div className="mt-2 text-xs">
                        <details>
                          <summary className="cursor-pointer text-blue-600 hover:text-blue-800 dark:text-blue-400">
                            Webhook ID Troubleshooting
                          </summary>
                          <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded">
                            <p className="text-gray-600 dark:text-gray-300 mb-1">If you're experiencing issues with the webhook ID:</p>
                            <ol className="list-decimal list-inside space-y-1 text-gray-600 dark:text-gray-300">
                              <li>Verify you're using the correct ID from the PayPal Developer Dashboard</li>
                              <li>Check that the webhook was created in the correct environment (sandbox vs production)</li>
                              <li>Ensure the webhook URL is exactly <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">https://certcop.freshbeats.ai/api/webhooks/paypal</code> in production, or your development URL in test environments</li>
                              <li>To debug webhooks: <a 
                                href="/api/webhooks/paypal/debug" 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="text-blue-600 hover:text-blue-800 dark:text-blue-400"
                              >Open Webhook Debug Tool</a></li>
                            </ol>
                          </div>
                        </details>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-3">
                    <div className="flex items-center">
                      <input
                        id="paypal-auto-capture"
                        name="paypal-auto-capture"
                        type="checkbox"
                        checked={paypalSettings.config?.autoCapture || false}
                        onChange={() => setPaypalSettings({ 
                          ...paypalSettings, 
                          config: { 
                            ...paypalSettings.config, 
                            autoCapture: !paypalSettings.config?.autoCapture 
                          } 
                        })}
                        disabled={!isEditable}
                        className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                      />
                      <label htmlFor="paypal-auto-capture" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                        Auto-capture Payments
                      </label>
                    </div>

                    <div className="flex items-center">
                      <input
                        id="paypal-subscriptions"
                        name="paypal-subscriptions"
                        type="checkbox"
                        checked={paypalSettings.config?.supportSubscriptions || false}
                        onChange={() => setPaypalSettings({ 
                          ...paypalSettings, 
                          config: { 
                            ...paypalSettings.config, 
                            supportSubscriptions: !paypalSettings.config?.supportSubscriptions 
                          } 
                        })}
                        disabled={!isEditable}
                        className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                      />
                      <label htmlFor="paypal-subscriptions" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                        Subscription Support
                      </label>
                    </div>

                    <div className="flex items-center">
                      <input
                        id="paypal-refunds"
                        name="paypal-refunds"
                        type="checkbox"
                        checked={paypalSettings.config?.supportRefunds || false}
                        onChange={() => setPaypalSettings({ 
                          ...paypalSettings, 
                          config: { 
                            ...paypalSettings.config, 
                            supportRefunds: !paypalSettings.config?.supportRefunds 
                          } 
                        })}
                        disabled={!isEditable}
                        className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                      />
                      <label htmlFor="paypal-refunds" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                        Support Refunds
                      </label>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      PayPal Button Customization
                    </label>
                    <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-3 mt-2">
                      <div>
                        <label htmlFor="paypal-button-color" className="block text-sm text-gray-700 dark:text-gray-300">
                          Button Color
                        </label>
                        <select
                          id="paypal-button-color"
                          name="paypal-button-color"
                          value={paypalSettings.config?.buttonColor || 'blue'}
                          onChange={(e) => setPaypalSettings({ 
                            ...paypalSettings, 
                            config: { 
                              ...paypalSettings.config, 
                              buttonColor: e.target.value 
                            } 
                          })}
                          disabled={!isEditable}
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                          <option value="blue">Blue</option>
                          <option value="gold">Gold</option>
                          <option value="silver">Silver</option>
                          <option value="white">White</option>
                          <option value="black">Black</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="paypal-button-shape" className="block text-sm text-gray-700 dark:text-gray-300">
                          Button Shape
                        </label>
                        <select
                          id="paypal-button-shape"
                          name="paypal-button-shape"
                          value={paypalSettings.config?.buttonShape || 'rect'}
                          onChange={(e) => setPaypalSettings({ 
                            ...paypalSettings, 
                            config: { 
                              ...paypalSettings.config, 
                              buttonShape: e.target.value 
                            } 
                          })}
                          disabled={!isEditable}
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                          <option value="rect">Rectangle</option>
                          <option value="pill">Pill</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="paypal-button-label" className="block text-sm text-gray-700 dark:text-gray-300">
                          Button Label
                        </label>
                        <select
                          id="paypal-button-label"
                          name="paypal-button-label"
                          value={paypalSettings.config?.buttonLabel || 'paypal'}
                          onChange={(e) => setPaypalSettings({ 
                            ...paypalSettings, 
                            config: { 
                              ...paypalSettings.config, 
                              buttonLabel: e.target.value 
                            } 
                          })}
                          disabled={!isEditable}
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        >
                          <option value="paypal">PayPal</option>
                          <option value="checkout">Checkout</option>
                          <option value="buynow">Buy Now</option>
                          <option value="pay">Pay</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Test connection button */}
                  {isEditable && (
                    <div className="mt-4">
                      {testMessage && (
                        <div className={`mb-3 px-3 py-2 ${testMessage.type === 'success' ? 'bg-green-50 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-50 text-red-800 dark:bg-red-900 dark:text-red-200'} rounded-md`}>
                          <p className="font-medium">{testMessage.text}</p>
                          {testMessage.details && <p className="mt-1 text-xs">{testMessage.details}</p>}
                        </div>
                      )}
                      <div className="flex justify-end space-x-2">
                        {paypalSettings.credentials?.webhookId && (
                          <button
                            type="button"
                            onClick={() => handleTestPaypalConnection(true)}
                            disabled={isTesting || !paypalSettings.credentials?.clientId || !paypalSettings.credentials?.clientSecret}
                            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600 disabled:opacity-50"
                            title="Test only API credentials, skip webhook validation"
                          >
                            {isTesting ? (
                              <>
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700 dark:text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Testing...
                              </>
                            ) : "Test API Only"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTestPaypalConnection(false)}
                          disabled={isTesting || !paypalSettings.credentials?.clientId || !paypalSettings.credentials?.clientSecret}
                          className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600 disabled:opacity-50"
                        >
                          {isTesting ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700 dark:text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Testing...
                            </>
                          ) : "Test Connection"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </dd>
          </div>

          {/* Stripe Integration (placeholder for future expansion) */}
          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Stripe Integration
            </dt>
            <dd className="mt-1 text-sm text-gray-900 dark:text-white sm:mt-0 sm:col-span-2">
              <div className="flex items-start">
                <div className="flex items-center h-5">
                  <input
                    id="stripe-enabled"
                    name="stripe-enabled"
                    type="checkbox"
                    checked={stripeSettings.enabled}
                    onChange={handleStripeToggle}
                    disabled={!isEditable}
                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                  />
                </div>
                <div className="ml-3 text-sm">
                  <label htmlFor="stripe-enabled" className="font-medium text-gray-700 dark:text-gray-300">
                    Enable Stripe Integration
                  </label>
                  <p className="text-gray-500 dark:text-gray-400">
                    Allow users to pay with credit/debit cards via Stripe. (Coming Soon)
                  </p>
                </div>
              </div>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
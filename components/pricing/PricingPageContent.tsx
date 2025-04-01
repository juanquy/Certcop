'use client';

import Link from 'next/link';
import { usePricingSettings } from '@/components/layout/SiteSettings';

export default function PricingPageContent() {
  const settings = usePricingSettings();
  
  // Extract pricing plans
  const plans = settings?.plans || [
    {
      id: 'free',
      name: 'Free',
      price: '$0',
      description: 'Perfect for small teams or personal projects.',
      featured: false,
      features: [
        'Up to 3 certificates',
        'Basic monitoring',
        'Email alerts for expiration',
        'Community support',
      ],
    },
    {
      id: 'basic',
      name: 'Basic',
      price: '$9.99',
      description: 'For freelancers and small businesses.',
      featured: false,
      features: [
        'Up to 10 certificates',
        'Enhanced monitoring',
        'Email alerts for expiration',
        'Certificate renewal reminders',
        'Standard support',
        '7-day history',
      ],
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '$19.99',
      description: 'For growing businesses with advanced certificate needs.',
      featured: true,
      features: [
        'Up to 50 certificates',
        'Advanced monitoring',
        'Email and SMS alerts',
        'Certificate renewal assistance',
        'Priority support',
        '30-day certificate logs and history',
        'Basic reporting',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: '$49.99',
      description: 'Custom certificate management for organizations.',
      featured: false,
      features: [
        'Unlimited certificates',
        'Premium monitoring',
        'Multi-channel alerts',
        'Automated certificate renewal',
        'Dedicated support',
        'API access',
        'Custom integrations',
        'SLA guarantees',
        'Advanced analytics',
      ],
    },
  ];
  
  // Extract discount settings
  const discounts = settings?.discounts || {
    enableAnnualDiscount: true,
    annualDiscountPercentage: 20,
  };
  
  return (
    <main className="flex min-h-screen flex-col">
      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Link href="/" className="text-xl font-bold text-blue-600">
                  CertCop
                </Link>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link 
                href="/auth/login" 
                className="text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400"
              >
                Login
              </Link>
              <Link 
                href="/auth/register" 
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Pricing Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl font-bold mb-4">Choose the Right Plan for Your Needs</h1>
          <p className="text-xl max-w-2xl mx-auto">
            Our flexible pricing options are designed to grow with your certificate management requirements.
          </p>
        </div>
      </section>

      {/* Pricing Plans */}
      <section id="plans" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Billing Toggle */}
          {discounts.enableAnnualDiscount && (
            <div className="flex justify-center mb-12">
              <div className="inline-flex items-center bg-gray-100 dark:bg-gray-800 rounded-full p-1">
                <button className="py-2 px-4 rounded-full font-medium text-sm bg-white dark:bg-gray-700 shadow">
                  Monthly
                </button>
                <button className="py-2 px-4 rounded-full font-medium text-sm text-gray-600 dark:text-gray-300">
                  Annual (Save {discounts.annualDiscountPercentage}%)
                </button>
              </div>
            </div>
          )}
          
          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border transition-all ${
                  plan.featured
                    ? 'border-blue-500 ring-2 ring-blue-500 dark:border-blue-400 dark:ring-blue-400 transform scale-105 md:scale-110 z-10'
                    : 'border-gray-200 dark:border-gray-700 z-0'
                }`}
              >
                {plan.featured && (
                  <div className="bg-blue-500 text-white text-center py-1 text-sm font-medium">
                    Most Popular
                  </div>
                )}
                <div className="px-6 py-8">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                    {plan.name}
                  </h3>
                  {plan.code && (
                    <div className="text-xs text-gray-500 font-mono mb-2">
                      CODE: {plan.code}
                    </div>
                  )}
                  <div className="flex items-baseline mb-2">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      {plan.price}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400 ml-1">/mo</span>
                  </div>
                  {plan.billingCycle && (
                    <div className="mb-3 text-sm text-gray-500">
                      {plan.billingCycle}
                      {plan.yearlyDiscount && plan.billingCycle.includes('Yearly') && (
                        <span className="text-green-500 ml-1">
                          (Save {plan.yearlyDiscount}% yearly)
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {plan.description}
                  </p>
                  <Link
                    href={plan.id === 'free' ? '/auth/register' : '/contact'}
                    className={`block w-full py-2 px-4 rounded-md text-center font-medium ${
                      plan.featured
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600'
                    }`}
                  >
                    {plan.id === 'free' ? 'Sign Up Free' : plan.id === 'enterprise' ? 'Contact Sales' : 'Get Started'}
                  </Link>
                </div>
                <div className="px-6 pb-8">
                  <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-4 uppercase tracking-wider">
                    Features
                  </h4>
                  <ul className="space-y-3">
                    {plan.features && plan.features.length > 0 ? (
                      plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start">
                          <svg
                            className="h-5 w-5 text-green-500 mt-px flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                          <span className="ml-2 text-gray-600 dark:text-gray-400">
                            {feature}
                          </span>
                        </li>
                      ))
                    ) : (
                      <li className="text-gray-500">No features listed</li>
                    )}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                What happens when I exceed my certificate limit?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                You'll receive a notification when you approach your certificate limit. You can choose to upgrade your plan at any time to increase your limit, or continue with your current plan and manage your certificates within the limit.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                Can I upgrade or downgrade my plan later?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Yes, you can upgrade or downgrade your plan at any time. When upgrading, the new features will be available immediately. When downgrading, changes will take effect at the end of your current billing cycle.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                How does the annual discount work?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                When you choose annual billing, you receive a {discounts.annualDiscountPercentage}% discount compared to monthly billing. You'll be billed for the full year upfront, which helps you save money while ensuring uninterrupted certificate monitoring.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">
                What kind of support do you offer?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                All plans include some level of support. Free and Basic plans include community support through our forums. Pro plans include priority email support with faster response times. Enterprise plans include dedicated support with phone assistance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-xl mb-8">Join thousands of system administrators who trust CertCop for certificate management.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link 
              href="/auth/register" 
              className="bg-white text-blue-600 px-6 py-3 rounded-md font-medium text-center hover:bg-gray-100 transition-colors"
            >
              Sign Up For Free
            </Link>
            <Link 
              href="/contact" 
              className="border border-white text-white px-6 py-3 rounded-md font-medium text-center hover:bg-blue-700 transition-colors"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-lg font-bold mb-4">CertCop</h3>
              <p className="text-gray-400">
                The comprehensive SSL/TLS certificate monitoring solution for system administrators.
              </p>
              <p className="text-gray-400 mt-4">© {new Date().getFullYear()} CertCop. All rights reserved.</p>
            </div>
            
            <div>
              <h3 className="text-lg font-bold mb-4">Product</h3>
              <ul className="space-y-2">
                <li><Link href="/#features" className="text-gray-400 hover:text-white">Features</Link></li>
                <li><Link href="/pricing#plans" className="text-gray-400 hover:text-white">Pricing</Link></li>
                <li><Link href="/about" className="text-gray-400 hover:text-white">Security</Link></li>
                <li><Link href="/about" className="text-gray-400 hover:text-white">Roadmap</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-bold mb-4">Company</h3>
              <ul className="space-y-2">
                <li><Link href="/about" className="text-gray-400 hover:text-white">About Us</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Careers</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Blog</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Contact</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-bold mb-4">Resources</h3>
              <ul className="space-y-2">
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Documentation</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Support</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">API</Link></li>
                <li><Link href="/contact" className="text-gray-400 hover:text-white">Status</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
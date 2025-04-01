'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface CertificateFiltersProps {
  issuers: string[];
  currentIssuer: string;
  searchQuery: string;
  sortBy: string;
  sortDir: string;
}

export default function CertificateFilters({
  issuers,
  currentIssuer,
  searchQuery,
  sortBy,
  sortDir,
}: CertificateFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  
  // Local state for form inputs
  const [search, setSearch] = useState(searchQuery);
  const [issuer, setIssuer] = useState(currentIssuer);
  const [sort, setSort] = useState(sortBy);
  const [direction, setDirection] = useState(sortDir);
  
  // Update URL when filters change
  const updateFilters = () => {
    const params = new URLSearchParams();
    
    // Only add parameters with values
    if (search) params.set('search', search);
    if (issuer !== 'all') params.set('issuer', issuer);
    if (sort !== 'validTo') params.set('sort', sort);
    if (direction !== 'asc') params.set('dir', direction);
    
    // Include any status parameter from the current URL
    const currentUrl = new URL(window.location.href);
    const statusParam = currentUrl.searchParams.get('status');
    if (statusParam) params.set('status', statusParam);
    
    router.push(`${pathname}?${params.toString()}`);
  };
  
  // Reset filters to default
  const resetFilters = () => {
    setSearch('');
    setIssuer('all');
    setSort('validTo');
    setDirection('asc');
    
    // Preserve status if it exists
    const currentUrl = new URL(window.location.href);
    const statusParam = currentUrl.searchParams.get('status');
    
    if (statusParam) {
      router.push(`${pathname}?status=${statusParam}`);
    } else {
      router.push(pathname);
    }
  };
  
  // Handle search submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters();
  };
  
  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4 mb-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Form */}
        <div className="flex-grow">
          <form onSubmit={handleSearchSubmit} className="flex">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20">
                  <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"/>
                </svg>
              </div>
              <input
                type="search"
                className="block w-full p-2 pl-10 text-sm text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                placeholder="Search domains, issuers..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="p-2 ml-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
            >
              Search
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div>
            <label htmlFor="issuer-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Issuer
            </label>
            <select
              id="issuer-select"
              value={issuer}
              onChange={(e) => {
                setIssuer(e.target.value);
                setTimeout(updateFilters, 0);
              }}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            >
              <option value="all">All Issuers</option>
              {issuers.map((issuerName) => (
                <option key={issuerName} value={issuerName}>
                  {issuerName}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label htmlFor="sort-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sort By
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setTimeout(updateFilters, 0);
              }}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            >
              <option value="name">Name</option>
              <option value="domain">Domain</option>
              <option value="issuedBy">Issuer</option>
              <option value="validFrom">Valid From</option>
              <option value="validTo">Expiry Date</option>
              <option value="createdAt">Date Added</option>
            </select>
          </div>
          
          <div>
            <label htmlFor="direction-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Direction
            </label>
            <select
              id="direction-select"
              value={direction}
              onChange={(e) => {
                setDirection(e.target.value);
                setTimeout(updateFilters, 0);
              }}
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
          
          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="py-2 px-4 text-sm font-medium text-gray-900 bg-white rounded-lg border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:outline-none focus:ring-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:bg-gray-700 dark:hover:text-white dark:focus:ring-gray-700"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
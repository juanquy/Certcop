'use client';

import { useState, useEffect } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import Link from 'next/link';

ChartJS.register(
  ArcElement, 
  Tooltip, 
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title
);

// EmptyChart component for when there is no data
function EmptyChart({ type }) {
  return (
    <div className="flex flex-col items-center justify-center h-full">
      <div className="text-center">
        <svg className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
        </svg>
        <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400">No certificate data</h3>
        <p className="text-sm text-gray-500 dark:text-gray-500 mt-1 mb-4">Add certificates to see {type} analytics</p>
        <Link
          href="/certificates/add"
          className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
        >
          Add Certificate
        </Link>
      </div>
    </div>
  );
}

export function CertificateStatusChart() {
  const [chartData, setChartData] = useState({
    labels: ['Active', 'Expiring Soon', 'Expired', 'Revoked'],
    datasets: [
      {
        label: 'Certificate Status',
        data: [0, 0, 0, 0], // Start with no data
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(255, 99, 132, 0.6)',
          'rgba(153, 102, 255, 0.6)'
        ],
        borderColor: [
          'rgba(75, 192, 192, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(153, 102, 255, 1)'
        ],
        borderWidth: 1,
      },
    ],
  });
  const [hasData, setHasData] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/certificates/stats');
        if (!response.ok) {
          throw new Error('Failed to fetch certificate stats');
        }
        
        const data = await response.json();
        
        if (data.hasData) {
          setChartData({
            labels: ['Active', 'Expiring Soon', 'Expired', 'Revoked'],
            datasets: [
              {
                label: 'Certificate Status',
                data: [
                  data.stats.status.active, 
                  data.stats.status.expiring, 
                  data.stats.status.expired, 
                  data.stats.status.revoked
                ],
                backgroundColor: [
                  'rgba(75, 192, 192, 0.6)',
                  'rgba(255, 206, 86, 0.6)',
                  'rgba(255, 99, 132, 0.6)',
                  'rgba(153, 102, 255, 0.6)'
                ],
                borderColor: [
                  'rgba(75, 192, 192, 1)',
                  'rgba(255, 206, 86, 1)',
                  'rgba(255, 99, 132, 1)',
                  'rgba(153, 102, 255, 1)'
                ],
                borderWidth: 1,
              },
            ],
          });
          setHasData(true);
        } else {
          setHasData(false);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching certificate status data:', error);
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!hasData) {
    return <EmptyChart type="status" />;
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        display: true,
      }
    }
  };
  
  return <Doughnut data={chartData} options={options} />;
}

export function ExpirationTimelineChart() {
  const [chartData, setChartData] = useState({
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    datasets: [
      {
        label: 'Certificates Expiring',
        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], // Start with no data
        borderColor: 'rgba(255, 99, 132, 1)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        tension: 0.4
      },
    ],
  });
  const [hasData, setHasData] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/certificates/stats');
        if (!response.ok) {
          throw new Error('Failed to fetch certificate stats');
        }
        
        const data = await response.json();
        
        if (data.hasData) {
          // Get current month names for the next 12 months
          const months = [];
          const currentDate = new Date();
          for (let i = 0; i < 12; i++) {
            const month = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
            months.push(month.toLocaleString('default', { month: 'short' }));
          }
          
          setChartData({
            labels: months,
            datasets: [
              {
                label: 'Certificates Expiring',
                data: data.stats.expirationTimeline,
                borderColor: 'rgba(255, 99, 132, 1)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                tension: 0.4
              },
            ],
          });
          setHasData(data.stats.expirationTimeline.some(count => count > 0));
        } else {
          setHasData(false);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching certificate expiration data:', error);
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        display: true,
      },
      title: {
        display: true,
        text: 'Certificate Expirations By Month',
      },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!hasData) {
    return <EmptyChart type="expiration" />;
  }

  return <Line options={options} data={chartData} />;
}

export function CertificateTypeChart() {
  const [chartData, setChartData] = useState({
    labels: ['DV', 'OV', 'EV', 'Self-Signed', 'Wildcard'],
    datasets: [
      {
        label: 'Certificate Types',
        data: [0, 0, 0, 0, 0], // Start with no data
        backgroundColor: [
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 159, 64, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
          'rgba(255, 99, 132, 0.6)',
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(255, 159, 64, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 99, 132, 1)',
        ],
        borderWidth: 1,
      },
    ],
  });
  const [hasData, setHasData] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/certificates/stats');
        if (!response.ok) {
          throw new Error('Failed to fetch certificate stats');
        }
        
        const data = await response.json();
        
        if (data.hasData) {
          setChartData({
            labels: ['DV', 'OV', 'EV', 'Self-Signed', 'Wildcard'],
            datasets: [
              {
                label: 'Certificate Types',
                data: [
                  data.stats.types.dv,
                  data.stats.types.ov,
                  data.stats.types.ev,
                  data.stats.types.selfSigned,
                  data.stats.types.wildcard
                ],
                backgroundColor: [
                  'rgba(54, 162, 235, 0.6)',
                  'rgba(255, 159, 64, 0.6)',
                  'rgba(75, 192, 192, 0.6)',
                  'rgba(153, 102, 255, 0.6)',
                  'rgba(255, 99, 132, 0.6)',
                ],
                borderColor: [
                  'rgba(54, 162, 235, 1)',
                  'rgba(255, 159, 64, 1)',
                  'rgba(75, 192, 192, 1)',
                  'rgba(153, 102, 255, 1)',
                  'rgba(255, 99, 132, 1)',
                ],
                borderWidth: 1,
              },
            ],
          });
          
          // Check if there's at least one certificate in any category
          const hasAnyData = Object.values(data.stats.types).some(count => count > 0);
          setHasData(hasAnyData);
        } else {
          setHasData(false);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching certificate types data:', error);
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!hasData) {
    return <EmptyChart type="type" />;
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        display: true,
      }
    }
  };
  
  return <Doughnut data={chartData} options={options} />;
}
'use client';

import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

interface VisitorData {
  timestamp: string;
  count: number;
}

interface VisitorChartProps {
  hours?: number;
  domain?: string;
  refreshInterval?: number; // in seconds
}

export default function VisitorChart({
  hours = 1,
  domain = 'certcop.freshbeats.ai',
  refreshInterval = 60
}: VisitorChartProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visitorData, setVisitorData] = useState<VisitorData[]>([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [uniqueVisitors, setUniqueVisitors] = useState(0);

  const fetchVisitorData = async () => {
    try {
      setLoading(true);
      
      // Add cache busting parameter to prevent browser caching
      const timestamp = new Date().getTime();
      const response = await fetch(`/api/statistics/visitors?hours=${hours}&domain=${domain}&t=${timestamp}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch visitor data: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.statistics) {
        // Set the stats from the data
        setTotalVisits(data.statistics.totalVisits);
        setUniqueVisitors(data.statistics.uniqueVisitors);
        
        // Format the chart data
        const chartData = data.statistics.visitsByMinute.map((visit: any) => ({
          timestamp: new Date(visit.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          count: visit.count
        }));
        
        setVisitorData(chartData);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err: any) {
      console.error('Error fetching visitor data:', err);
      setError(err.message || 'Failed to load visitor data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchVisitorData();
    
    // Setup refresh interval
    const interval = setInterval(fetchVisitorData, refreshInterval * 1000);
    
    return () => clearInterval(interval);
  }, [hours, domain, refreshInterval]);

  if (loading && visitorData.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error && visitorData.length === 0) {
    return (
      <div className="text-red-500 text-center p-4">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          Visitor Activity (Past {hours} hour{hours !== 1 ? 's' : ''})
        </h3>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          <span className="bg-blue-100 text-blue-800 text-xs font-semibold mr-2 px-2.5 py-0.5 rounded dark:bg-blue-900 dark:text-blue-300">
            Total: {totalVisits}
          </span>
          <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded dark:bg-green-900 dark:text-green-300">
            Unique: {uniqueVisitors}
          </span>
        </div>
      </div>
      <div className="h-64 w-full">
        {visitorData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={visitorData}
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="timestamp"
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                allowDecimals={false}
                min={0}
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                formatter={(value: number) => [`${value} visits`, 'Visits']}
                labelFormatter={(label) => `Time: ${label}`}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="count" 
                name="Visits" 
                stroke="#3b82f6" 
                activeDot={{ r: 8 }} 
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            No visitor data available for the selected time period
          </div>
        )}
      </div>
      <div className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
        Domain: {domain} • Refreshes every {refreshInterval} seconds
      </div>
    </div>
  );
}
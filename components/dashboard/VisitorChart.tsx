'use client';

import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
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
  domain = 'certcop.freshbeats.ai', // Always use the normalized domain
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
          'Pragma': 'no-cache',
          'Accept': 'application/json'
        }
      });
      
      try {
        if (!response.ok) {
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errorData = await response.json();
            throw new Error(`Failed to fetch visitor data: ${errorData.error || response.status}`);
          } else {
            throw new Error(`Failed to fetch visitor data: ${response.status}`);
          }
        }
        
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          console.error('Invalid content type received:', contentType);
          throw new Error('Server returned invalid content type');
        }
        
        const data = await response.json();
        
        if (data.success && data.statistics) {
          // Set the stats from the data
          setTotalVisits(data.statistics.totalVisits);
          setUniqueVisitors(data.statistics.uniqueVisitors);
          
          // Log raw data for debugging
          console.log('Visitor API response:', data.statistics);
          console.log('Raw visits by minute data:', data.statistics.visitsByMinute);
        
        // Format the chart data
        // Ensure we have data for each minute even if no visits occurred
        let chartData = [];
        
        // Create a base timeline of minutes
        const now = new Date();
        const timeSlots: Record<string, any> = {};
        
        // Generate all time slots for the past hour with 0 counts
        for (let i = 0; i < 60; i++) {
          const timeSlot = new Date(now);
          timeSlot.setMinutes(now.getMinutes() - i);
          timeSlot.setSeconds(0);
          timeSlot.setMilliseconds(0);
          
          const timeKey = timeSlot.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          
          timeSlots[timeKey] = {
            timestamp: timeKey,
            count: 0,
            dateObj: timeSlot // We'll use this for sorting
          };
        }
        
        // Fill in actual data where we have visits
        if (data.statistics.visitsByMinute && data.statistics.visitsByMinute.length > 0) {
          data.statistics.visitsByMinute.forEach((visit: any) => {
            const visitTime = new Date(visit.timestamp);
            const timeKey = visitTime.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            
            // Only override if we have this timeslot in our map
            if (timeSlots[timeKey]) {
              timeSlots[timeKey].count = visit.count;
            }
          });
        }
        
        // Convert the map to an array and sort chronologically
        chartData = Object.values(timeSlots)
          .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
          .map(({timestamp, count}) => ({timestamp, count}));
        
        // For bar charts, we might want to show fewer data points for readability
        // If we have full hour data (60 points), sample it down to 15-minute intervals for display
        if (chartData.length > 20) {
          const sampledData = [];
          for (let i = 0; i < chartData.length; i++) {
            // Keep points at 15-minute intervals (0, 15, 30, 45 minutes)
            // or points with non-zero counts (actual visits)
            const minute = parseInt(chartData[i].timestamp.split(':')[1]);
            if (minute % 15 === 0 || chartData[i].count > 0) {
              sampledData.push(chartData[i]);
            }
          }
          chartData = sampledData;
        }
        
        console.log('Formatted chart data:', chartData);
        setVisitorData(chartData);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (parseError) {
      console.error('Error parsing visitor data response:', parseError);
      throw new Error(`Failed to parse response: ${parseError.message}`);
    }
    } catch (err: any) {
      console.error('Error fetching visitor data:', err);
      setError(err.message || 'Failed to load visitor data');
      
      // Keep any existing data to prevent UI from breaking completely
      if (visitorData.length === 0) {
        // Create some empty placeholder data if we have none
        const emptyData = [];
        const now = new Date();
        for (let i = 0; i < 12; i++) {
          const time = new Date(now);
          time.setMinutes(now.getMinutes() - (i * 5));
          emptyData.push({
            timestamp: time.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            count: 0
          });
        }
        setVisitorData(emptyData);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // If in development, trigger a fake visit
    async function triggerVisit() {
      if (process.env.NODE_ENV === 'development') {
        try {
          console.log('[VisitorChart] Dev environment - triggering test visit for stats');
          // Don't actually make a request - just manually create a visit record
          // This is for testing only, in development mode
          await fetch('/api/statistics/visitors/test-visit', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              'Pragma': 'no-cache'
            },
            body: JSON.stringify({ domain }),
            cache: 'no-store'
          }).then(response => {
            if (!response.ok) {
              console.error('[VisitorChart] Test visit request failed:', response.status);
            }
            return response.text();
          }).then(text => {
            try {
              // Try to parse as JSON, but don't fail if it's not
              const json = JSON.parse(text);
              console.log('[VisitorChart] Test visit response:', json);
            } catch (e) {
              console.error('[VisitorChart] Failed to parse test visit response:', e);
              // Just log the first 100 characters to see what we got
              console.log('[VisitorChart] Response text (truncated):', text.substring(0, 100));
            }
          });
        } catch (error) {
          console.error('[VisitorChart] Error triggering test visit:', error);
        }
      }
    }

    // First trigger a test visit, then fetch the data
    triggerVisit().then(() => {
      // Initial fetch
      fetchVisitorData();
      
      // Setup refresh interval
      const interval = setInterval(fetchVisitorData, refreshInterval * 1000);
      
      return () => clearInterval(interval);
    });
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
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={visitorData}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="timestamp"
              tick={{ fontSize: 12 }}
              interval={Math.min(Math.floor(visitorData.length / 10), 4)} // Adjust label density based on data points
              angle={-45}
              textAnchor="end"
              height={60}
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
            <Bar 
              dataKey="count" 
              name="Visits" 
              fill="#3b82f6"
              radius={[2, 2, 0, 0]} // Slightly rounded tops
              maxBarSize={20} // Control bar width
              isAnimationActive={false}
              // Use a label to show count above bars with visits
              label={(props) => {
                const { x, y, width, height, value } = props;
                return value > 0 ? (
                  <text 
                    x={x + width / 2} 
                    y={y - 5} 
                    fill="#3b82f6" 
                    textAnchor="middle" 
                    fontSize={11}
                    fontWeight="bold"
                  >
                    {value}
                  </text>
                ) : null;
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
        Domain: {domain} • Refreshes every {refreshInterval} seconds
      </div>
    </div>
  );
}
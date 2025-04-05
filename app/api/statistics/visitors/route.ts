import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import PageVisit from '@/models/PageVisit';

// GET /api/statistics/visitors
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      const response = NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Only admins and superadmins can view visitor statistics
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      const response = NextResponse.json({ success: false, error: 'Permission denied' }, { status: 403 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Parse query parameters
    const url = new URL(req.url);
    const hoursParam = url.searchParams.get('hours');
    const hours = hoursParam ? parseInt(hoursParam, 10) : 1;
    const domain = url.searchParams.get('domain') || 'certcop.freshbeats.ai';
    
    console.log(`[Visitor Stats] Fetching visitor stats for domain: ${domain}, hours: ${hours}`);
    
    try {
      // Connect to the database
      await dbConnect();
      
      try {
        // Check if we have any visits at all in the database
        const totalRecords = await PageVisit.countDocuments({});
        console.log(`[Visitor Stats] Total records in PageVisit collection: ${totalRecords}`);
        
        // Check records for the specific domain
        const domainRecords = await PageVisit.countDocuments({ domainName: domain });
        console.log(`[Visitor Stats] Records for domain ${domain}: ${domainRecords}`);
        
        // Get statistics in parallel
        const [totalVisits, visitsByMinute, uniqueVisitors] = await Promise.all([
          PageVisit.getHourlyVisits(hours, domain),
          PageVisit.getVisitsByMinute(hours, domain),
          PageVisit.getUniqueVisitors(hours, domain)
        ]);
        
        // Get the unique visitor count (handle empty results)
        const uniqueCount = uniqueVisitors.length > 0 ? uniqueVisitors[0].uniqueVisitors : 0;
        
        // Get most visited pages
        const mostVisitedPages = await PageVisit.aggregate([
          {
            $match: {
              timestamp: { 
                $gte: new Date(new Date().getTime() - hours * 60 * 60 * 1000) 
              },
              domainName: domain
            }
          },
          {
            $group: {
              _id: "$path",
              count: { $sum: 1 }
            }
          },
          {
            $sort: { count: -1 }
          },
          {
            $limit: 5
          }
        ]);
        
        const response = NextResponse.json({
          success: true,
          statistics: {
            totalVisits,
            uniqueVisitors: uniqueCount,
            visitsByMinute,
            mostVisitedPages,
            timeframe: {
              hours,
              from: new Date(new Date().getTime() - hours * 60 * 60 * 1000),
              to: new Date()
            },
            domain
          }
        });
        
        // Always ensure the Content-Type header is set correctly
        response.headers.set('Content-Type', 'application/json');
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        response.headers.set('Pragma', 'no-cache');
        response.headers.set('Expires', '0');
        
        return response;
      } catch (statsError) {
        console.error('Error retrieving visitor statistics:', statsError);
        const response = NextResponse.json(
          { success: false, error: 'Error retrieving visitor statistics', details: statsError.message },
          { status: 500 }
        );
        response.headers.set('Content-Type', 'application/json');
        return response;
      }
    } catch (dbError) {
      console.error('Error connecting to database:', dbError);
      const response = NextResponse.json(
        { success: false, error: 'Database connection error', details: dbError.message },
        { status: 500 }
      );
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
  } catch (error: any) {
    console.error('Error fetching visitor statistics:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to fetch visitor statistics', details: error.message },
      { status: 500 }
    );
    response.headers.set('Content-Type', 'application/json');
    return response;
  }
}
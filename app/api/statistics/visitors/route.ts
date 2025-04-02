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
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only admins and superadmins can view visitor statistics
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Parse query parameters
    const url = new URL(req.url);
    const hoursParam = url.searchParams.get('hours');
    const hours = hoursParam ? parseInt(hoursParam, 10) : 1;
    const domain = url.searchParams.get('domain') || 'certcop.freshbeats.ai';
    
    // Connect to the database
    await dbConnect();
    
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
    
    return NextResponse.json({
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
  } catch (error: any) {
    console.error('Error fetching visitor statistics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch visitor statistics', details: error.message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import PageVisit from '@/models/PageVisit';

// Helper function to create PageVisit record
async function createVisit(visitData: any) {
  try {
    await dbConnect();
    return await PageVisit.create(visitData);
  } catch (error) {
    console.error('Error creating page visit:', error);
    throw error;
  }
}

// POST /api/statistics/visitors/test-visit - Used from middleware for actual visits
export async function POST(req: NextRequest) {
  try {
    try {
      // Connect to the database
      await dbConnect();
    } catch (dbError) {
      console.error('Error connecting to database:', dbError);
      const response = NextResponse.json(
        { success: false, error: 'Database connection error', details: dbError.message },
        { status: 500 }
      );
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Parse request body with error handling
    let body = {};
    try {
      body = await req.json();
    } catch (parseError) {
      console.error('Error parsing request body:', parseError);
      const response = NextResponse.json(
        { success: false, error: 'Invalid JSON in request body' },
        { status: 400 }
      );
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Check if this is a middleware tracking request (has path and sessionId)
    if (body.path && body.sessionId) {
      try {
        // This is a tracking request from middleware
        console.log(`[Visit Tracking API] Recording visit for path: ${body.path}`);
        
        // Create the visit record
        const visit = await PageVisit.create({
          path: body.path,
          referrer: body.referrer || '',
          userAgent: body.userAgent || '',
          ipAddress: body.ipAddress || '127.0.0.1',
          userId: body.userId || null,
          timestamp: new Date(body.timestamp) || new Date(),
          sessionId: body.sessionId,
          domainName: body.domainName || 'certcop.freshbeats.ai'
        });
        
        console.log(`[Visit Tracking API] Successfully recorded visit: ${visit._id}`);
        
        const response = NextResponse.json({ success: true, visitId: visit._id });
        response.headers.set('Content-Type', 'application/json');
        return response;
      } catch (visitError) {
        console.error('Error creating visit record:', visitError);
        const response = NextResponse.json(
          { success: false, error: 'Failed to create visit record', details: visitError.message },
          { status: 500 }
        );
        response.headers.set('Content-Type', 'application/json');
        return response;
      }
    }

    // Below is the original test-visit functionality for admins
    try {
      // Get the authenticated user for test visits
      const session = await getServerSession(authOptions);
      if (!session) {
        const response = NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        response.headers.set('Content-Type', 'application/json');
        return response;
      }
      
      // Only admins and superadmins can use the test functionality
      if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
        const response = NextResponse.json({ success: false, error: 'Permission denied' }, { status: 403 });
        response.headers.set('Content-Type', 'application/json');
        return response;
      }
      
      const domain = body.domain || 'certcop.freshbeats.ai';
      
      console.log(`[Test-Visit] Creating test visit for ${domain}`);
      
      // Create a few test visits over the last hour
      const now = new Date();
      const visits = [];
      
      // Create test visits with error handling for each one
      try {
        // Create one visit for the current minute
        const visit1 = await PageVisit.create({
          path: '/test-page',
          referrer: 'test-referrer',
          userAgent: 'Test User Agent',
          ipAddress: '127.0.0.1',
          userId: session.user.id,
          timestamp: new Date(),
          sessionId: 'test-session-1',
          domainName: domain
        });
        
        visits.push(visit1);
        
        // Create another visit 15 minutes ago
        const visit2 = await PageVisit.create({
          path: '/dashboard',
          referrer: 'test-referrer',
          userAgent: 'Test User Agent',
          ipAddress: '127.0.0.1',
          userId: session.user.id,
          timestamp: new Date(now.getTime() - 15 * 60 * 1000),
          sessionId: 'test-session-2',
          domainName: domain
        });
        
        visits.push(visit2);
        
        // Create a third visit 30 minutes ago
        const visit3 = await PageVisit.create({
          path: '/certificates',
          referrer: 'test-referrer',
          userAgent: 'Test User Agent',
          ipAddress: '127.0.0.1',
          userId: session.user.id,
          timestamp: new Date(now.getTime() - 30 * 60 * 1000),
          sessionId: 'test-session-3',
          domainName: domain
        });
        
        visits.push(visit3);
        
        // Create a fourth visit 45 minutes ago
        const visit4 = await PageVisit.create({
          path: '/settings',
          referrer: 'test-referrer',
          userAgent: 'Test User Agent',
          ipAddress: '127.0.0.1',
          userId: session.user.id,
          timestamp: new Date(now.getTime() - 45 * 60 * 1000),
          sessionId: 'test-session-4',
          domainName: domain
        });
        
        visits.push(visit4);
        
        console.log(`[Test-Visit] Created ${visits.length} test visits`);
        
        const response = NextResponse.json({
          success: true,
          message: `Created ${visits.length} test visits for domain ${domain}`,
          visits: visits.map(v => ({ _id: v._id, path: v.path, timestamp: v.timestamp }))
        });
        response.headers.set('Content-Type', 'application/json');
        return response;
      } catch (createError) {
        console.error('Error creating test visits:', createError);
        const response = NextResponse.json(
          { success: false, error: 'Failed to create test visits', details: createError.message },
          { status: 500 }
        );
        response.headers.set('Content-Type', 'application/json');
        return response;
      }
    } catch (authError) {
      console.error('Error in authentication:', authError);
      const response = NextResponse.json(
        { success: false, error: 'Authentication error', details: authError.message },
        { status: 401 }
      );
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
  } catch (error: any) {
    console.error('Error handling visit request:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to process request', details: error.message },
      { status: 500 }
    );
    response.headers.set('Content-Type', 'application/json');
    return response;
  }
}
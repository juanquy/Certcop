import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';
import Activity from '@/models/Activity';
import PaymentSetting from '@/models/PaymentSetting';

// Helper function to get online users (active in the last 30 minutes)
async function getOnlineUsers() {
  // Create a fresh date object for 30 minutes ago
  const thirtyMinutesAgo = new Date();
  thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
  
  console.log(`[SuperAdmin] Looking for users active since: ${thirtyMinutesAgo.toISOString()}`);
  
  try {
    // Ensure we have a proper date comparison by using a cleaned date object
    const isoDateString = thirtyMinutesAgo.toISOString();
    
    // Force MongoDB to use an index by using proper query operators
    // Also ensure we only include users with valid lastLoginAt (not null) values
    const onlineUsers = await User.find({
      lastLoginAt: { 
        $gte: new Date(isoDateString),
        $ne: null  // Exclude users with null lastLoginAt (logged out users)
      }
    })
    .sort({ lastLoginAt: -1 }) // Sort by most recently active first
    .select('email firstName lastName role lastLoginAt')
    .lean();
    
    console.log(`[SuperAdmin] Found ${onlineUsers.length} online users`);
    
    // Log the lastLoginAt timestamps for debugging
    onlineUsers.forEach(user => {
      console.log(`[SuperAdmin] User ${user.email} last login: ${new Date(user.lastLoginAt).toISOString()}`);
    });
    
    return onlineUsers;
  } catch (error) {
    console.error('[SuperAdmin] Error getting online users:', error);
    return []; // Return empty array in case of error to avoid breaking the dashboard
  }
}

// Helper function to get latest registered users with their plans
async function getLatestUsers(limit = 5) {
  const latestUsers = await User.find()
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('email firstName lastName plan createdAt')
    .lean();
  
  return latestUsers;
}

// Helper function to get PayPal daily income
async function getPayPalDailyIncome() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get PayPal payment activities for today
  const paypalActivities = await Activity.find({
    type: 'payment_webhook',
    'details.provider': 'paypal',
    'details.eventType': { $in: ['PAYMENT.SALE.COMPLETED', 'BILLING.SUBSCRIPTION.ACTIVATED'] },
    createdAt: { $gte: today }
  }).lean();
  
  // Extract payment amounts from the activities
  let dailyIncome = 0;
  const transactions = [];
  
  for (const activity of paypalActivities) {
    if (activity.details && activity.details.resource) {
      const resource = activity.details.resource;
      
      // Extract amount depending on the event type
      let amount = 0;
      let currency = 'USD';
      let transactionId = '';
      
      if (resource.amount) {
        // Regular payment
        amount = parseFloat(resource.amount.total || 0);
        currency = resource.amount.currency || 'USD';
        transactionId = resource.id;
      } else if (resource.billing_agreement_id) {
        // Subscription payment
        amount = parseFloat(resource.amount ? resource.amount.total : 0);
        currency = resource.amount ? resource.amount.currency : 'USD';
        transactionId = resource.id;
      }
      
      if (amount > 0) {
        dailyIncome += amount;
        transactions.push({
          id: transactionId,
          amount,
          currency,
          timestamp: activity.createdAt
        });
      }
    }
  }
  
  return {
    dailyIncome,
    transactions,
    currency: 'USD' // Default currency
  };
}

// GET /api/statistics/superadmin
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      const response = NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Only superadmins can access this endpoint
    if (session.user.role !== 'superadmin') {
      const response = NextResponse.json({ success: false, error: 'Permission denied' }, { status: 403 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    // Connect to the database
    try {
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
    
    try {
      // Get all statistics in parallel
      const [onlineUsers, latestUsers, paypalIncome, totalUsers, usersByPlan] = await Promise.all([
        getOnlineUsers(),
        getLatestUsers(5),
        getPayPalDailyIncome(),
        User.countDocuments(),
        User.aggregate([
          { $group: { _id: '$plan', count: { $sum: 1 } } },
          { $sort: { count: -1 } }
        ])
      ]);
      
      // Format the response with proper headers
      const response = NextResponse.json({
        success: true,
        statistics: {
          onlineUsers: {
            count: onlineUsers.length,
            users: onlineUsers
          },
          latestUsers,
          paymentStats: {
            dailyIncome: paypalIncome.dailyIncome,
            currency: paypalIncome.currency,
            transactions: paypalIncome.transactions
          },
          userStats: {
            totalUsers,
            usersByPlan
          }
        }
      });
      
      // Always ensure the Content-Type header is set correctly
      response.headers.set('Content-Type', 'application/json');
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
      
      return response;
    } catch (dataError) {
      console.error('Error retrieving statistics data:', dataError);
      const response = NextResponse.json(
        { success: false, error: 'Error retrieving statistics data', details: dataError.message },
        { status: 500 }
      );
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
  } catch (error: any) {
    console.error('Error fetching superadmin statistics:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to fetch superadmin statistics', details: error.message },
      { status: 500 }
    );
    response.headers.set('Content-Type', 'application/json');
    return response;
  }
}
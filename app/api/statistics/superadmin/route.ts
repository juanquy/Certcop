import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';
import Activity from '@/models/Activity';
import PaymentSetting from '@/models/PaymentSetting';

// Helper function to get online users (active in the last 30 minutes)
async function getOnlineUsers() {
  const thirtyMinutesAgo = new Date();
  thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
  
  console.log(`[SuperAdmin] Looking for users active since: ${thirtyMinutesAgo.toISOString()}`);
  
  // Find users with lastLoginAt in the last 30 minutes
  const onlineUsers = await User.find({
    lastLoginAt: { $gte: thirtyMinutesAgo }
  }).select('email firstName lastName role lastLoginAt').lean();
  
  console.log(`[SuperAdmin] Found ${onlineUsers.length} online users`);
  
  // Log the lastLoginAt timestamps for debugging
  onlineUsers.forEach(user => {
    console.log(`[SuperAdmin] User ${user.email} last login: ${new Date(user.lastLoginAt).toISOString()}`);
  });
  
  return onlineUsers;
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
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only superadmins can access this endpoint
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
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
    
    // Format the response
    return NextResponse.json({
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
  } catch (error: any) {
    console.error('Error fetching superadmin statistics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch superadmin statistics', details: error.message },
      { status: 500 }
    );
  }
}
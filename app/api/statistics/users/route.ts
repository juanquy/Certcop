import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// GET /api/statistics/users
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only admins and superadmins can view user statistics
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Get basic user statistics
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const adminUsers = await User.countDocuments({ 
      role: { $in: ['admin', 'superadmin'] } 
    });
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Get user registrations over time
    const now = new Date();
    const oneMonthAgo = new Date(now);
    oneMonthAgo.setMonth(now.getMonth() - 1);
    
    const userRegistrations = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: oneMonthAgo }
        }
      },
      {
        $group: {
          _id: { 
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id': 1 }
      }
    ]);
    
    // Get last login statistics 
    const lastLogins = await User.aggregate([
      {
        $match: {
          lastLoginAt: { $exists: true }
        }
      },
      {
        $sort: { lastLoginAt: -1 }
      },
      {
        $limit: 5
      },
      {
        $project: {
          _id: 1,
          firstName: 1,
          lastName: 1,
          email: 1,
          lastLoginAt: 1
        }
      }
    ]);
    
    return NextResponse.json({
      statistics: {
        totalUsers,
        activeUsers,
        adminUsers,
        usersByRole,
        userRegistrations,
        lastLogins
      }
    });
  } catch (error: any) {
    console.error('Error fetching user statistics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user statistics', details: error.message },
      { status: 500 }
    );
  }
}
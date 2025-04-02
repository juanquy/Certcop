import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// This endpoint is for updating a user's lastLoginAt timestamp for testing purposes
export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Update the user's lastLoginAt timestamp
    const updatedUser = await User.findByIdAndUpdate(
      session.user.id,
      { lastLoginAt: new Date() },
      { new: true }
    );
    
    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    console.log(`[API] Updated lastLoginAt for user ${session.user.id} to ${updatedUser.lastLoginAt}`);
    
    return NextResponse.json({
      success: true,
      lastLoginAt: updatedUser.lastLoginAt
    });
  } catch (error: any) {
    console.error('Error updating lastLoginAt:', error);
    return NextResponse.json(
      { error: 'Failed to update lastLoginAt', details: error.message },
      { status: 500 }
    );
  }
}

// GET endpoint to fetch online users count (for testing purposes)
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Get timestamp for 30 minutes ago
    const thirtyMinutesAgo = new Date();
    thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
    
    // Count users who have logged in within the last 30 minutes
    const onlineUsersCount = await User.countDocuments({
      lastLoginAt: { $gte: thirtyMinutesAgo }
    });
    
    // Get list of online users for debugging
    const onlineUsers = await User.find({
      lastLoginAt: { $gte: thirtyMinutesAgo }
    }).select('email firstName lastName role lastLoginAt').lean();
    
    return NextResponse.json({
      success: true,
      onlineUsersCount,
      thirtyMinutesAgo: thirtyMinutesAgo.toISOString(),
      onlineUsers
    });
  } catch (error: any) {
    console.error('Error getting online users:', error);
    return NextResponse.json(
      { error: 'Failed to get online users', details: error.message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// This endpoint is for updating a user's lastLoginAt timestamp
export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      const response = NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    try {
      // Connect to the database
      await dbConnect();
      
      try {
        // Get the current time with proper milliseconds
        const now = new Date();
        
        // Update the user's lastLoginAt timestamp
        const updatedUser = await User.findByIdAndUpdate(
          session.user.id,
          { lastLoginAt: now },
          { new: true }
        );
        
        if (!updatedUser) {
          const response = NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
          response.headers.set('Content-Type', 'application/json');
          return response;
        }
        
        console.log(`[API] Updated lastLoginAt for user ${session.user.id} to ${updatedUser.lastLoginAt}`);
        
        // Get timestamp for 30 minutes ago
        const thirtyMinutesAgo = new Date();
        thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
        
        // Get list of online users for verification
        const onlineUsers = await User.find({
          lastLoginAt: { 
            $gte: thirtyMinutesAgo,
            $ne: null // Exclude users with null lastLoginAt (logged out users)
          }
        }).select('email firstName lastName role lastLoginAt').lean();
        
        console.log(`[API] Found ${onlineUsers.length} online users after update`);
        
        // List the online users for debugging
        onlineUsers.forEach(user => {
          console.log(`[API] Online user: ${user.email}, last login: ${new Date(user.lastLoginAt).toISOString()}`);
        });
        
        const response = NextResponse.json({
          success: true,
          lastLoginAt: updatedUser.lastLoginAt,
          onlineUsers: onlineUsers.length
        });
        response.headers.set('Content-Type', 'application/json');
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        response.headers.set('Pragma', 'no-cache');
        return response;
      } catch (userError) {
        console.error('Error updating user:', userError);
        const response = NextResponse.json(
          { success: false, error: 'Error updating user', details: userError.message },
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
    console.error('Error updating lastLoginAt:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to update lastLoginAt', details: error.message },
      { status: 500 }
    );
    response.headers.set('Content-Type', 'application/json');
    return response;
  }
}

// GET endpoint to fetch online users count
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      const response = NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      response.headers.set('Content-Type', 'application/json');
      return response;
    }
    
    try {
      // Connect to the database
      await dbConnect();
      
      try {
        // Get timestamp for 30 minutes ago
        const thirtyMinutesAgo = new Date();
        thirtyMinutesAgo.setMinutes(thirtyMinutesAgo.getMinutes() - 30);
        
        console.log(`[API] GET online users - Looking for users active since: ${thirtyMinutesAgo.toISOString()}`);
        
        // Count users who have logged in within the last 30 minutes
        const onlineUsersCount = await User.countDocuments({
          lastLoginAt: { 
            $gte: thirtyMinutesAgo,
            $ne: null // Exclude users with null lastLoginAt (logged out users)
          }
        });
        
        // Get list of online users for debugging
        const onlineUsers = await User.find({
          lastLoginAt: { 
            $gte: thirtyMinutesAgo,
            $ne: null // Exclude users with null lastLoginAt (logged out users)
          }
        }).select('email firstName lastName role lastLoginAt').lean();
        
        console.log(`[API] GET online users - Found ${onlineUsers.length} online users`);
        
        // Log each online user for debugging
        onlineUsers.forEach(user => {
          console.log(`[API] Online user: ${user.email}, last login: ${new Date(user.lastLoginAt).toISOString()}`);
        });
        
        const response = NextResponse.json({
          success: true,
          onlineUsersCount,
          thirtyMinutesAgo: thirtyMinutesAgo.toISOString(),
          onlineUsers
        });
        response.headers.set('Content-Type', 'application/json');
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        response.headers.set('Pragma', 'no-cache');
        return response;
      } catch (userError) {
        console.error('Error retrieving online users:', userError);
        const response = NextResponse.json(
          { success: false, error: 'Error retrieving online users', details: userError.message },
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
    console.error('Error getting online users:', error);
    const response = NextResponse.json(
      { success: false, error: 'Failed to get online users', details: error.message },
      { status: 500 }
    );
    response.headers.set('Content-Type', 'application/json');
    return response;
  }
}
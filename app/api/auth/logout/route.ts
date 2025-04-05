import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// Export dynamic to skip static generation
export const dynamic = 'force-dynamic';

// Export runtime to specify server-side execution
export const runtime = 'nodejs';

export async function GET() {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    
    // Create response with a success message
    const response = NextResponse.json({ 
      success: true,
      logoutTime: Date.now(), // Add timestamp for cache-busting
      clearCache: true // Signal to client that cache should be cleared
    });
    
    // Get all cookies
    const cookieStore = cookies();
    const allCookies = cookieStore.getAll();
    
    // Clear all auth-related cookies
    for (const cookie of allCookies) {
      if (cookie.name.startsWith('next-auth') || 
          cookie.name.includes('token') || 
          cookie.name.includes('session')) {
        response.cookies.delete(cookie.name);
      }
    }
    
    // Add strong cache-control headers to prevent caching of logout response
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    response.headers.set('Surrogate-Control', 'no-store');
    
    // Clear-Site-Data is a powerful header that can help with clearing cache/cookies
    // Note: Not all browsers support this header yet
    response.headers.set('Clear-Site-Data', '"cache", "cookies", "storage"');
    
    // Add content-type to ensure proper parsing
    response.headers.set('Content-Type', 'application/json; charset=utf-8');
    
    // If we have a user session, update their lastLoginAt to indicate they are not online
    if (session && session.user && session.user.id) {
      // Connect to the database
      await dbConnect();
      
      // Set lastLoginAt to null to indicate user is offline
      await User.findByIdAndUpdate(
        session.user.id,
        { lastLoginAt: null }
      );
      
      console.log(`[Logout] Updated user ${session.user.id} to offline status`);
    }
    
    return response;
  } catch (error) {
    console.error('[Logout] Error updating user status:', error);
    
    // Still return success even if we fail to update the database
    // since the main logout functionality (clearing cookies) should work
    const response = NextResponse.json({ success: true });
    
    // Get all cookies
    const cookieStore = cookies();
    const allCookies = cookieStore.getAll();
    
    // Clear all auth-related cookies
    for (const cookie of allCookies) {
      if (cookie.name.startsWith('next-auth') || 
          cookie.name.includes('token') || 
          cookie.name.includes('session')) {
        response.cookies.delete(cookie.name);
      }
    }
    
    return response;
  }
}
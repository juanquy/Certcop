import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import dbConnect from '@/lib/dbConnect';
import PageVisit from '@/models/PageVisit';

// Function to track page visits
async function trackPageVisit(request: NextRequest, token: any) {
  try {
    // Only track actual page visits, not API calls or static assets
    const { pathname } = request.nextUrl;
    if (
      pathname.startsWith('/api/') ||
      pathname.startsWith('/_next/') ||
      pathname.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico|js|css)($|\?)/)
    ) {
      return;
    }
    
    // Connect to DB
    await dbConnect();
    
    // Get visitor information
    const userAgent = request.headers.get('user-agent') || '';
    const referrer = request.headers.get('referer') || '';
    
    // Get IP address from various headers (X-Forwarded-For is common for proxied requests)
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ipAddress = forwardedFor ? forwardedFor.split(',')[0].trim() : '127.0.0.1';
    
    // Use a cookie to track sessions
    let sessionId = request.cookies.get('certcop_session_id')?.value;
    
    // If no session ID exists, create one
    if (!sessionId) {
      sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    }
    
    // Create the visit record
    await PageVisit.create({
      path: pathname,
      referrer,
      userAgent,
      ipAddress,
      userId: token?.id,
      timestamp: new Date(),
      sessionId,
      domainName: request.headers.get('host') || 'certcop.freshbeats.ai'
    });
    
    // Return the session ID so we can set a cookie if needed
    return sessionId;
  } catch (error) {
    // Log but don't block the request if tracking fails
    console.error('[Visit Tracking] Error tracking page visit:', error);
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const path = pathname + search;
  
  // Log the request for debugging
  console.log(`[Middleware] Processing request for: ${path}`);
  
  // Auth token check
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  
  // Define public paths
  const publicPaths = [
    '/',
    '/pricing',
    '/about',
    '/contact',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/image-test.html',
    '/image-test-updated.html',
    '/simple-image-test.html',
    '/clear-image-cache.js',
    '/favicon.ico'
  ];
  
  // Check for image requests with improved detection
  const isImageRequest = (
    path.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico)($|\?)/) ||
    path.includes('/uploads/') ||
    path.includes('/images/') ||
    path.includes('/icons/')
  );
  
  // Skip auth check for static files, public API endpoints, and images
  if (
    path.startsWith('/_next/') || 
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/settings/website/public') ||
    path.startsWith('/api/upload') ||
    path.includes('/test/') ||
    path.includes('/placeholder') ||
    path.includes('/public/') ||
    isImageRequest ||
    path === '/custom-styles.css' ||
    path === '/clear-image-cache.js'
  ) {
    console.log(`[Middleware] Allowing access to static resource or public API: ${path}`);
    
    // For image requests, add cache control headers
    if (isImageRequest || path.endsWith('.css') || path.endsWith('.js')) {
      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
      response.headers.set('Access-Control-Allow-Origin', '*');
      return response;
    }
    
    return NextResponse.next();
  }
  
  // Check if the path is public
  const isPublicPath = publicPaths.some(publicPath => 
    path === publicPath
  );
  
  // If the user is not authenticated and the path is not public, redirect to login
  if (!token && !isPublicPath) {
    console.log(`[Middleware] Redirecting unauthenticated user from: ${path} to login`);
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
  
  // Check role-based access for admin-only routes
  // Allow access to account settings for all authenticated users
  const isAccountSettingsPath = pathname.startsWith('/settings/account');
  const isAdminPath = 
    (pathname.startsWith('/settings') && !isAccountSettingsPath) || 
    pathname.startsWith('/api/settings') || 
    pathname.startsWith('/admin');
  
  // Check for superadmin-only routes
  const isSuperAdminPath = 
    pathname.startsWith('/superadmin') || 
    pathname.startsWith('/api/statistics/superadmin');
  
  // Handle superadmin-only routes
  if (isSuperAdminPath && token?.role !== 'superadmin') {
    console.log(`[Middleware] Access denied for non-superadmin user to: ${path}`);
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  // Handle admin-only routes
  if (isAdminPath && token?.role !== 'admin' && token?.role !== 'superadmin') {
    console.log(`[Middleware] Access denied for non-admin user to: ${path}`);
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  // Track the page visit
  const sessionId = await trackPageVisit(request, token);
  
  // If we need to set a session cookie
  if (sessionId && !request.cookies.get('certcop_session_id')) {
    const response = NextResponse.next();
    
    // Set the session cookie to expire in 24 hours
    response.cookies.set('certcop_session_id', sessionId, {
      maxAge: 60 * 60 * 24, // 24 hours
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    
    return response;
  }
  
  return NextResponse.next();
}
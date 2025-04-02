import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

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
    isImageRequest
  ) {
    console.log(`[Middleware] Allowing access to static resource or public API: ${path}`);
    
    // For image requests, add cache control headers
    if (isImageRequest) {
      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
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
  
  return NextResponse.next();
}
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Export configuration to use Node.js runtime instead of Edge
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/webhooks (API routes that need to be public)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api/webhooks|_next/static|_next/image|favicon.ico|public).*)',
  ],
};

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
  
  // Enhanced image request detection with more robust pattern matching
  const isImageRequest = (
    path.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico)($|\?|&)/) ||
    path.includes('/uploads/') ||
    path.includes('/images/') ||
    path.includes('/icons/') ||
    path.includes('/public/uploads/')
  );
  
  // Skip auth check for static files, public API endpoints, images, and service worker files
  if (
    path.startsWith('/_next/') || 
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/settings/website/public') ||
    path.startsWith('/api/upload') ||
    path.includes('/test/') ||
    path.includes('/placeholder') ||
    path.includes('/public/') ||
    path.includes('/uploads/') ||
    isImageRequest ||
    path === '/custom-styles.css' ||
    path === '/clear-image-cache.js' ||
    path === '/register-sw.js' ||
    path === '/service-worker.js'
  ) {
    console.log(`[Middleware] Allowing access to static resource or public API: ${path}`);
    
    // For image requests, add aggressive cache control headers
    if (isImageRequest || path.endsWith('.css') || path.endsWith('.js') || path.includes('_next/static/chunks/') || path.includes('_next/static/javascript/')) {
      const response = NextResponse.next();
      
      // Enhanced JavaScript detection with more patterns
      const isJavaScriptFile = 
        path.endsWith('.js') || 
        path.includes('_next/static/chunks/') || 
        path.includes('_next/static/javascript/') ||
        path.includes('_next/static/development/') ||
        path.includes('/webpack-') ||
        path.includes('/chunks/') ||
        path.includes('/_buildManifest.js') ||
        path.includes('/_ssgManifest.js');
        
      // Set correct content type for all JavaScript files to avoid parsing errors
      if (isJavaScriptFile) {
        console.log(`[Middleware] Setting JavaScript content-type for: ${path}`);
        response.headers.set('Content-Type', 'application/javascript; charset=utf-8');
        response.headers.set('X-Content-Type-Options', 'nosniff');
      }
      
      // Special handling for service worker files - allow caching but with short TTL
      if (path === '/service-worker.js' || path === '/register-sw.js') {
        // Service worker needs caching control but should be cached for a short time for proper operation
        console.log(`[Middleware] Setting service worker headers for: ${path}`);
        response.headers.set('Content-Type', 'application/javascript; charset=utf-8');
        response.headers.set('Cache-Control', 'public, max-age=60');
        response.headers.set('Service-Worker-Allowed', '/');
        response.headers.set('Access-Control-Allow-Origin', '*');
        response.headers.set('X-Content-Type-Options', 'nosniff');
      } else if (path === '/clear-image-cache.js') {
        // Special handling for cache clearing script
        console.log(`[Middleware] Setting cache-clear script headers for: ${path}`);
        response.headers.set('Content-Type', 'application/javascript; charset=utf-8');
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        response.headers.set('Pragma', 'no-cache');
        response.headers.set('Expires', '0');
        response.headers.set('Access-Control-Allow-Origin', '*');
        response.headers.set('X-Content-Type-Options', 'nosniff');
      } else if (isJavaScriptFile) {
        // Special handling for all other JavaScript files
        console.log(`[Middleware] Setting Next.js JavaScript headers for: ${path}`);
        response.headers.set('Content-Type', 'application/javascript; charset=utf-8');
        response.headers.set('Cache-Control', 'public, max-age=3600');
        response.headers.set('X-Content-Type-Options', 'nosniff');
      } else {
        // Most aggressive cache control settings to prevent caching for other assets
        response.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        response.headers.set('Pragma', 'no-cache');
        response.headers.set('Expires', '0');
        response.headers.set('Access-Control-Allow-Origin', '*');
        response.headers.set('Surrogate-Control', 'no-store');
        // Add a vary header to prevent CDN caching
        response.headers.set('Vary', '*');
      }
      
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
  
  // Page visit tracking has been moved to a separate API route

  return NextResponse.next();
}
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const path = pathname + search;
  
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
  ];
  
  // Skip auth check for static files, public API endpoints, images
  if (
    path.startsWith('/_next/') || 
    path.startsWith('/api/auth/') ||
    path.startsWith('/api/contact') || 
    path.startsWith('/api/settings/website/public') ||
    path.startsWith('/api/upload') ||
    path.includes('/images/') || 
    path.includes('/icons/') ||
    path.includes('/public/') ||
    path.includes('/uploads/') ||
    path.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico|js|css)($|\?)/)
  ) {
    return NextResponse.next();
  }
  
  // Check if the path is public
  const isPublicPath = publicPaths.some(publicPath => path === publicPath);
  
  // If the user is not authenticated and the path is not public, redirect to login
  if (!token && !isPublicPath) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
  
  // Check role-based access
  const isAccountSettingsPath = pathname.startsWith('/settings/account');
  const isAdminPath = (pathname.startsWith('/settings') && !isAccountSettingsPath) || 
                      pathname.startsWith('/api/settings') || 
                      pathname.startsWith('/admin');
  
  const isSuperAdminPath = pathname.startsWith('/superadmin') || 
                          pathname.startsWith('/api/statistics/superadmin');
  
  // Handle superadmin-only routes
  if (isSuperAdminPath && token?.role !== 'superadmin') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  
  // Handle admin-only routes
  if (isAdminPath && token?.role !== 'admin' && token?.role !== 'superadmin') {
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  return NextResponse.next();
}
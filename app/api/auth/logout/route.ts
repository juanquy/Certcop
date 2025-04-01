import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  // Get all cookies
  const cookieStore = cookies();
  const allCookies = cookieStore.getAll();
  
  // Create response with a success message
  const response = NextResponse.json({ success: true });
  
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
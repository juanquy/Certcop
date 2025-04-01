import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/options';
import crypto from 'crypto';

// For admin users who need a global API key for testing purposes
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Only allow admins and superadmins to access this endpoint
    if (!session || !['admin', 'superadmin'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 401 }
      );
    }
    
    // Generate a temporary global admin key (for testing only)
    // Format: admin_[random hex] to easily identify admin keys
    const adminKey = `admin_${crypto.randomBytes(16).toString('hex')}`;
    
    return NextResponse.json({
      apiKey: adminKey,
      isAdmin: true,
      isGlobal: true,
      message: 'This is a temporary global admin key for testing purposes only'
    });
  } catch (error) {
    console.error('Error generating admin API key:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
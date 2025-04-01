import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// GET /api/users/plan - Get current user's plan
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Get the user's plan and role
    const user = await User.findById(session.user.id).select('plan role').lean();
    
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // If the user is an admin or superadmin, they are effectively on an Enterprise plan
    if (user.role === 'admin' || user.role === 'superadmin') {
      return NextResponse.json({ plan: 'enterprise', role: user.role });
    }
    
    // For regular users, return their actual plan
    return NextResponse.json({ plan: user.plan || 'free', role: user.role });
  } catch (error: any) {
    console.error('Error fetching user plan:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user plan', details: error.message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';

export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Count certificates owned by this user
    const count = await Certificate.countDocuments({ createdBy: session.user.id });
    
    return NextResponse.json({ count });
  } catch (error: any) {
    console.error('Error counting certificates:', error);
    return NextResponse.json(
      { error: 'Failed to count certificates', details: error.message },
      { status: 500 }
    );
  }
}
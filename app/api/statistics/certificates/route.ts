import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import Certificate from '@/models/Certificate';
import dbConnect from '@/lib/dbConnect';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    // Check if user is authenticated
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // Get total certificates
    const total = await Certificate.countDocuments({ createdBy: session.user.id });
    
    // If there are no certificates, return default values
    if (total === 0) {
      return NextResponse.json({
        success: true,
        total: 0,
        active: 0,
        expiring: 0,
        expired: 0,
        nextExpiry: 0,
        sslScore: 100
      });
    }
    
    // Get counts by status
    const now = new Date();
    const thirtyDaysFromNow = new Date(now);
    thirtyDaysFromNow.setDate(now.getDate() + 30);
    
    const active = await Certificate.countDocuments({ 
      createdBy: session.user.id,
      validTo: { $gt: thirtyDaysFromNow },
      status: { $ne: 'revoked' }
    });
    
    const expiring = await Certificate.countDocuments({ 
      createdBy: session.user.id,
      validTo: { $lte: thirtyDaysFromNow, $gt: now },
      status: { $ne: 'revoked' }
    });
    
    const expired = await Certificate.countDocuments({ 
      createdBy: session.user.id,
      validTo: { $lte: now },
      status: { $ne: 'revoked' }
    });
    
    // Find the next certificate to expire (if any)
    let nextExpiry = 0;
    const nextToExpire = await Certificate.findOne({
      createdBy: session.user.id,
      validTo: { $gt: now }
    }).sort({ validTo: 1 });
    
    if (nextToExpire) {
      const daysUntilExpiry = Math.ceil((nextToExpire.validTo.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      nextExpiry = daysUntilExpiry;
    }
    
    // Calculate SSL health score
    // Formula: 100 - (expired/total*50) - (expiring/total*25)
    const expiredPenalty = expired / total * 50;
    const expiringPenalty = expiring / total * 25;
    let sslScore = Math.round(100 - expiredPenalty - expiringPenalty);
    sslScore = Math.max(0, Math.min(100, sslScore)); // Ensure score is between 0-100
    
    return NextResponse.json({
      success: true,
      total,
      active,
      expiring,
      expired,
      nextExpiry,
      sslScore
    });
  } catch (error) {
    console.error('Error fetching certificate statistics:', error);
    return NextResponse.json({ error: 'Failed to fetch certificate statistics' }, { status: 500 });
  }
}
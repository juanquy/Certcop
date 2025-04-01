import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import Certificate from '@/models/Certificate';
import dbConnect from '@/lib/dbConnect';

// GET certificate statistics
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    // Check if user is authenticated
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // Get counts of certificates by status
    const now = new Date();
    const thirtyDaysFromNow = new Date(now);
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const totalCertificates = await Certificate.countDocuments({ createdBy: session.user.id });
    
    // If there are no certificates, return an empty stats response
    if (totalCertificates === 0) {
      return NextResponse.json({
        success: true,
        hasData: false,
        stats: {
          status: { active: 0, expiring: 0, expired: 0, revoked: 0 },
          expirationTimeline: Array(12).fill(0),
          types: { dv: 0, ov: 0, ev: 0, selfSigned: 0, wildcard: 0 }
        }
      });
    }
    
    // Get status counts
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
    
    const revoked = await Certificate.countDocuments({ 
      createdBy: session.user.id,
      status: 'revoked'
    });
    
    // Get expiration timeline by month for the next 12 months
    const expirationTimeline = [];
    const currentDate = new Date();
    
    for (let i = 0; i < 12; i++) {
      const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + i + 1, 0);
      
      const count = await Certificate.countDocuments({
        createdBy: session.user.id,
        validTo: { $gte: monthStart, $lte: monthEnd }
      });
      
      expirationTimeline.push(count);
    }
    
    // Calculate certificate types (this is approximate since we don't have explicit type fields)
    const wildcardCount = await Certificate.countDocuments({
      createdBy: session.user.id,
      domain: { $regex: '\\*\\.' }
    });
    
    // For demo purposes, we'll use some heuristics to guess the cert type
    // In a real application, you'd have specific fields for this
    const selfSignedCount = Math.floor(totalCertificates * 0.1); // Assuming 10% are self-signed
    const evCount = Math.floor((totalCertificates - selfSignedCount - wildcardCount) * 0.2); // Assuming 20% of the rest are EV
    const ovCount = Math.floor((totalCertificates - selfSignedCount - wildcardCount - evCount) * 0.3); // Assuming 30% of the remainder are OV
    const dvCount = totalCertificates - selfSignedCount - wildcardCount - evCount - ovCount; // The rest are DV
    
    return NextResponse.json({
      success: true,
      hasData: totalCertificates > 0,
      stats: {
        status: {
          active,
          expiring,
          expired,
          revoked
        },
        expirationTimeline,
        types: {
          dv: dvCount,
          ov: ovCount,
          ev: evCount,
          selfSigned: selfSignedCount,
          wildcard: wildcardCount
        }
      }
    });
  } catch (error) {
    console.error('Error fetching certificate statistics:', error);
    return NextResponse.json({ error: 'Failed to fetch certificate statistics' }, { status: 500 });
  }
}
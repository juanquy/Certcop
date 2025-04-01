import User from '@/models/User';
import Certificate from '@/models/Certificate';
import { NextResponse } from 'next/server';

interface PlanLimits {
  [key: string]: number;
}

// Define the certificate limits for each plan
const CERTIFICATE_LIMITS: PlanLimits = {
  'free': 3,
  'basic': 10,
  'pro': 50,
  'enterprise': Number.MAX_SAFE_INTEGER // Effectively unlimited
};

/**
 * Check if a user has reached their certificate limit based on their plan
 */
export async function checkCertificateLimit(userId: string): Promise<{
  canAdd: boolean;
  currentCount: number;
  maxAllowed: number;
  errorResponse?: NextResponse;
}> {
  try {
    // Get the user's plan and role
    const user = await User.findById(userId).select('plan role').lean();
    if (!user) {
      return {
        canAdd: false,
        currentCount: 0,
        maxAllowed: 0,
        errorResponse: NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      };
    }
    
    // Admins and superadmins always have unlimited certificates
    if (user.role === 'admin' || user.role === 'superadmin') {
      const currentCount = await Certificate.countDocuments({ createdBy: userId });
      return {
        canAdd: true,
        currentCount,
        maxAllowed: Number.MAX_SAFE_INTEGER
      };
    }
    
    // For regular users, determine plan limit
    const userPlan = user.plan || 'free';
    const maxCertificates = CERTIFICATE_LIMITS[userPlan] || CERTIFICATE_LIMITS.free;
    
    // Count current certificates
    const currentCount = await Certificate.countDocuments({ createdBy: userId });
    
    // Check if adding another certificate would exceed the limit
    const canAdd = currentCount < maxCertificates;
    
    if (!canAdd) {
      return {
        canAdd,
        currentCount,
        maxAllowed: maxCertificates,
        errorResponse: NextResponse.json(
          { 
            error: 'Certificate limit reached', 
            message: `Your ${userPlan} plan allows a maximum of ${maxCertificates} certificates. Please upgrade your plan to add more.`,
            currentCount,
            maxAllowed: maxCertificates,
            plan: userPlan
          },
          { status: 403 }
        )
      };
    }
    
    return {
      canAdd,
      currentCount,
      maxAllowed: maxCertificates
    };
  } catch (error: any) {
    console.error('Error checking certificate limit:', error);
    return {
      canAdd: false,
      currentCount: 0,
      maxAllowed: 0,
      errorResponse: NextResponse.json(
        { error: 'Failed to check certificate limit', details: error.message },
        { status: 500 }
      )
    };
  }
}

/**
 * Get the certificate limits for a specific plan
 */
export function getPlanLimit(plan: string): number {
  return CERTIFICATE_LIMITS[plan] || CERTIFICATE_LIMITS.free;
}
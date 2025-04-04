import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// POST /api/users/[id]/password - Change password
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Users can only change their own password, admins and superadmins can change any password 
    // except other superadmins
    if (session.user.id !== params.id && 
        session.user.role !== 'admin' && 
        session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }
    
    // Get the user whose password will be changed
    const user = await User.findById(params.id);
    
    // Check if the user exists
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // Regular users changing their own password must provide current password
    // Admins/superadmins can skip this when changing other users' passwords
    const { currentPassword, newPassword } = await req.json();
    
    if (!newPassword || newPassword.length < 8) {
      return NextResponse.json({ 
        error: 'New password must be at least 8 characters long' 
      }, { status: 400 });
    }
    
    // If changing own password or if not an admin, verify current password
    if (session.user.id === params.id || 
        (session.user.role !== 'admin' && session.user.role !== 'superadmin')) {
      
      if (!currentPassword) {
        return NextResponse.json({ 
          error: 'Current password is required' 
        }, { status: 400 });
      }
      
      // Verify current password
      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        return NextResponse.json({ 
          error: 'Current password is incorrect' 
        }, { status: 400 });
      }
    }
    
    // Admin role restrictions: Only superadmins can change admin passwords
    if (user.role === 'admin' && 
        session.user.role === 'admin' && 
        session.user.id !== params.id) {
      return NextResponse.json({ 
        error: 'Only superadmins can change admin passwords' 
      }, { status: 403 });
    }
    
    // Allow superadmins to change other superadmins' passwords
    // Only prevent admins from changing superadmin passwords
    if (user.role === 'superadmin' && 
        session.user.role !== 'superadmin' &&
        session.user.id !== params.id) {
      return NextResponse.json({ 
        error: 'Only superadmins can change another superadmin\'s password' 
      }, { status: 403 });
    }
    
    // Update the password
    user.password = newPassword;
    await user.save();
    
    return NextResponse.json({ 
      success: true,
      message: 'Password updated successfully'
    });
    
  } catch (error: any) {
    console.error('Error changing password:', error);
    return NextResponse.json(
      { error: 'Failed to change password', details: error.message },
      { status: 500 }
    );
  }
}
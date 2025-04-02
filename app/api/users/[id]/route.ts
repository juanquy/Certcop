import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';
import mongoose from 'mongoose';

// GET /api/users/[id]
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Users can view their own details, admins and superadmins can view any user details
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
    
    // Find the user
    const user = await User.findById(params.id)
      .select('-password -resetPasswordToken -resetPasswordExpires -activationToken -activationExpires')
      .lean();
    
    // Check if the user exists
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    return NextResponse.json({ user });
  } catch (error: any) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user', details: error.message },
      { status: 500 }
    );
  }
}

// PUT /api/users/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Users can update their own profiles, admins and superadmins can update any user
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
    
    // Parse the request body
    const updates = await req.json();
    
    // Security: Don't allow password updates through this endpoint
    delete updates.password;
    delete updates.resetPasswordToken;
    delete updates.resetPasswordExpires;
    delete updates.activationToken;
    delete updates.activationExpires;
    
    // Get the user we're trying to modify
    const userToUpdate = await User.findById(params.id);
    
    // Check if the user exists
    if (!userToUpdate) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // Role restrictions: Only superadmins can modify admin roles
    if (userToUpdate.role === 'admin' && updates.role && session.user.role !== 'superadmin') {
      return NextResponse.json({ 
        error: 'Only superadmins can modify admin roles' 
      }, { status: 403 });
    }
    
    // Prevent changing superadmin role unless you're a superadmin
    if (userToUpdate.role === 'superadmin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ 
        error: 'Only superadmins can modify superadmin users' 
      }, { status: 403 });
    }
    
    // Update the user
    const user = await User.findByIdAndUpdate(
      params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password -resetPasswordToken -resetPasswordExpires -activationToken -activationExpires');
    
    return NextResponse.json({ user });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user', details: error.message },
      { status: 500 }
    );
  }
}

// PATCH /api/users/[id] - For partial updates (e.g. status changes)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only admins and superadmins can patch users
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }
    
    // Parse the request body
    const updates = await req.json();
    
    // Restrict fields that can be patched (only allow status changes)
    const allowedUpdates = {};
    if ('isActive' in updates) {
      allowedUpdates['isActive'] = updates.isActive;
    }
    
    // Get the user we're trying to modify
    const userToUpdate = await User.findById(params.id);
    
    // Check if the user exists
    if (!userToUpdate) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // Prevent changing superadmin status unless you're a superadmin
    if (userToUpdate.role === 'superadmin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ 
        error: 'Only superadmins can modify superadmin users' 
      }, { status: 403 });
    }
    
    // Update the user
    const user = await User.findByIdAndUpdate(
      params.id,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    ).select('-password -resetPasswordToken -resetPasswordExpires -activationToken -activationExpires');
    
    return NextResponse.json({ user });
  } catch (error: any) {
    console.error('Error updating user status:', error);
    return NextResponse.json(
      { error: 'Failed to update user status', details: error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/users/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only superadmins can delete users
    if (session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }
    
    // Get the user we're trying to delete
    const userToDelete = await User.findById(params.id);
    
    // Check if the user exists
    if (!userToDelete) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    
    // Prevent deleting the last superadmin
    if (userToDelete.role === 'superadmin') {
      const superadminCount = await User.countDocuments({ role: 'superadmin' });
      if (superadminCount <= 1) {
        return NextResponse.json({ 
          error: 'Cannot delete the last superadmin user' 
        }, { status: 403 });
      }
    }
    
    // Delete the user
    await User.findByIdAndDelete(params.id);
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'Failed to delete user', details: error.message },
      { status: 500 }
    );
  }
}
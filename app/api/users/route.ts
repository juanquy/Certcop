import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import User from '@/models/User';

// GET /api/users
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only admins and superadmins can get the list of users
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Parse query parameters
    const url = new URL(req.url);
    const search = url.searchParams.get('search') || '';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const role = url.searchParams.get('role') || '';
    const isActive = url.searchParams.has('isActive') ? 
      url.searchParams.get('isActive') === 'true' : null;
    const sort = url.searchParams.get('sort') || 'createdAt';
    const order = url.searchParams.get('order') || 'desc';
    
    // Build query
    let query: any = {};
    
    // Add search filter
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { organization: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Add role filter
    if (role) {
      query.role = role;
    }
    
    // Add isActive filter
    if (isActive !== null) {
      query.isActive = isActive;
    }
    
    // Determine sort direction
    const sortDirection = order === 'asc' ? 1 : -1;
    
    // Calculate skip for pagination
    const skip = (page - 1) * limit;
    
    // Find users
    const users = await User.find(query)
      .select('-password -resetPasswordToken -resetPasswordExpires -activationToken -activationExpires')
      .sort({ [sort]: sortDirection })
      .skip(skip)
      .limit(limit)
      .lean();
    
    // Count total users matching the query
    const total = await User.countDocuments(query);
    
    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users', details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/users
export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Only admins and superadmins can create users
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }
    
    // Connect to the database
    await dbConnect();
    
    // Parse the request body
    const userData = await req.json();
    
    // Only superadmins can create admin or superadmin users
    if ((userData.role === 'admin' || userData.role === 'superadmin') && 
        session.user.role !== 'superadmin') {
      return NextResponse.json({ 
        error: 'Only superadmins can create admin or superadmin users' 
      }, { status: 403 });
    }
    
    // Check if the email already exists
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      return NextResponse.json({ 
        error: 'Email already in use' 
      }, { status: 400 });
    }
    
    // Create the user
    const user = new User(userData);
    await user.save();
    
    // Strip sensitive fields
    const userObject = user.toObject();
    delete userObject.password;
    delete userObject.resetPasswordToken;
    delete userObject.resetPasswordExpires;
    delete userObject.activationToken;
    delete userObject.activationExpires;
    
    return NextResponse.json({ user: userObject }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Failed to create user', details: error.message },
      { status: 500 }
    );
  }
}
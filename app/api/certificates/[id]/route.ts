import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import mongoose from 'mongoose';

// GET /api/certificates/[id]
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
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid certificate ID' }, { status: 400 });
    }
    
    // Find the certificate
    const certificate = await Certificate.findOne({
      _id: params.id,
      createdBy: session.user.id,
    }).lean();
    
    // Check if the certificate exists
    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }
    
    return NextResponse.json({ certificate });
  } catch (error: any) {
    console.error('Error fetching certificate:', error);
    return NextResponse.json(
      { error: 'Failed to fetch certificate', details: error.message },
      { status: 500 }
    );
  }
}

// PUT /api/certificates/[id]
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
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid certificate ID' }, { status: 400 });
    }
    
    // Parse the request body
    const updates = await req.json();
    
    // Prevent changing the createdBy field
    delete updates.createdBy;
    
    // Convert dates to proper Date objects
    if (updates.validFrom) {
      updates.validFrom = new Date(updates.validFrom);
    }
    if (updates.validTo) {
      updates.validTo = new Date(updates.validTo);
    }
    
    // Get the existing certificate first (to reference in the activity)
    const existingCertificate = await Certificate.findOne({
      _id: params.id, 
      createdBy: session.user.id
    }).lean();
    
    // Check if the certificate exists
    if (!existingCertificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }
    
    // Update the certificate
    const certificate = await Certificate.findOneAndUpdate(
      { _id: params.id, createdBy: session.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    
    // Create activity record for this update
    try {
      // Import Activity model
      const Activity = mongoose.models.Activity || 
        mongoose.model('Activity', require('@/models/Activity').default.schema);
      
      // Create an activity record
      await Activity.create({
        type: 'certificate_updated',
        message: `Updated certificate for ${certificate.domain || 'unknown domain'}`,
        description: `Certificate details were updated`,
        relatedTo: certificate._id,
        relatedModel: 'Certificate',
        userId: session.user.id,
      });
      
      console.log('Created certificate_updated activity record');
    } catch (activityError) {
      // Log the error but don't fail the request
      console.error('Error creating activity record:', activityError);
    }
    
    return NextResponse.json({ certificate });
  } catch (error: any) {
    console.error('Error updating certificate:', error);
    return NextResponse.json(
      { error: 'Failed to update certificate', details: error.message },
      { status: 500 }
    );
  }
}

// DELETE /api/certificates/[id]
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
    
    // Connect to the database
    await dbConnect();
    
    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return NextResponse.json({ error: 'Invalid certificate ID' }, { status: 400 });
    }
    
    // Get the certificate details before deleting (for activity record)
    const certificate = await Certificate.findOne({
      _id: params.id,
      createdBy: session.user.id,
    }).lean();
    
    if (!certificate) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }
    
    // Delete the certificate
    const result = await Certificate.deleteOne({
      _id: params.id,
      createdBy: session.user.id,
    });
    
    // Check if the certificate was deleted
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Certificate not found' }, { status: 404 });
    }
    
    // Create activity record for this deletion
    try {
      // Import Activity model
      const Activity = mongoose.models.Activity || 
        mongoose.model('Activity', require('@/models/Activity').default.schema);
      
      // Create an activity record
      await Activity.create({
        type: 'certificate_deleted',
        message: `Deleted certificate for ${certificate.domain || 'unknown domain'}`,
        description: `Certificate was removed from the system`,
        userId: session.user.id,
      });
      
      console.log('Created certificate_deleted activity record');
    } catch (activityError) {
      // Log the error but don't fail the request
      console.error('Error creating activity record:', activityError);
    }
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting certificate:', error);
    return NextResponse.json(
      { error: 'Failed to delete certificate', details: error.message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Certificate from '@/models/Certificate';
import { checkCertificateLimit } from '@/lib/planLimits';

// GET /api/certificates
export async function GET(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // Parse query parameters
    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const issuer = url.searchParams.get('issuer');
    const search = url.searchParams.get('search');
    const sortBy = url.searchParams.get('sort') || 'validTo';
    const sortDir = url.searchParams.get('dir') || 'asc';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    
    // Build query
    const query: any = { createdBy: session.user.id };
    
    // Status filter
    if (status) {
      if (status === 'expiring') {
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        const now = new Date();
        query.validTo = { $gt: now, $lt: thirtyDaysFromNow };
      } else if (status === 'expired') {
        query.validTo = { $lt: new Date() };
      } else if (status === 'valid') {
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        query.validTo = { $gt: thirtyDaysFromNow };
      }
    }
    
    // Issuer filter
    if (issuer) {
      query.issuedBy = issuer;
    }
    
    // Search
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { domain: { $regex: search, $options: 'i' } },
        { issuedBy: { $regex: search, $options: 'i' } },
        { issuedTo: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Count total matching certificates
    const total = await Certificate.countDocuments(query);
    
    // Get certificates with pagination
    const certificates = await Certificate.find(query)
      .sort({ [sortBy]: sortDir === 'asc' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    
    return NextResponse.json({
      certificates,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      }
    });
  } catch (error: any) {
    console.error('Error fetching certificates:', error);
    return NextResponse.json(
      { error: 'Failed to fetch certificates', details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/certificates
export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // Check if the user has reached their certificate limit
    const limitCheck = await checkCertificateLimit(session.user.id);
    if (!limitCheck.canAdd) {
      return limitCheck.errorResponse || NextResponse.json(
        { error: 'Certificate limit reached' },
        { status: 403 }
      );
    }
    
    // Parse the request body
    const data = await req.json();
    
    // Set the user ID from the session
    data.createdBy = session.user.id;
    
    // Validate required fields
    const requiredFields = ['name', 'domain', 'issuedBy', 'issuedTo', 'validFrom', 'validTo', 'certificateContent'];
    for (const field of requiredFields) {
      if (!data[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }
    
    // Convert dates to proper Date objects
    if (data.validFrom) {
      data.validFrom = new Date(data.validFrom);
    }
    if (data.validTo) {
      data.validTo = new Date(data.validTo);
    }
    
    // Create the certificate
    const certificate = await Certificate.create(data);
    
    // Create activity record for the new certificate
    try {
      // Import Activity model
      const mongoose = require('mongoose');
      const Activity = mongoose.models.Activity || 
        mongoose.model('Activity', require('@/models/Activity').default.schema);
      
      // Create an activity record
      await Activity.create({
        type: 'certificate_added',
        message: `Added certificate for ${certificate.domain || 'unknown domain'}`,
        description: `New certificate was added to the system`,
        relatedTo: certificate._id,
        relatedModel: 'Certificate',
        userId: session.user.id,
      });
      
      console.log('Created certificate_added activity record');
    } catch (activityError) {
      // Log the error but don't fail the request
      console.error('Error creating activity record:', activityError);
    }
    
    return NextResponse.json({ certificate }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating certificate:', error);
    return NextResponse.json(
      { error: 'Failed to create certificate', details: error.message },
      { status: 500 }
    );
  }
}
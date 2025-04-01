import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Agent from '@/models/Agent';
import Certificate from '@/models/Certificate';
import User from '@/models/User';
import Activity from '@/models/Activity';

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    
    // Get API key from header or request body
    const headerApiKey = req.headers.get('x-api-key');
    const body = await req.json();
    const bodyApiKey = body.apiKey;
    const apiKey = headerApiKey || bodyApiKey;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 401 }
      );
    }
    
    // Get certificate data
    const { agentId, certificates, scanTime } = body;
    
    // Basic validation
    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }
    
    if (!certificates || !Array.isArray(certificates) || certificates.length === 0) {
      return NextResponse.json(
        { error: 'No certificates provided' },
        { status: 400 }
      );
    }
    
    let userId;
    let isAdminKey = false;
    let agent;
    
    // Check if it's an admin key (temporary keys for testing)
    if (apiKey.startsWith('admin_')) {
      isAdminKey = true;
      // Find any admin user to use for validation
      const adminUser = await User.findOne({ 
        role: { $in: ['admin', 'superadmin'] }
      }).select('_id email organization');
      
      if (!adminUser) {
        return NextResponse.json(
          { error: 'No admin user found for admin key' },
          { status: 401 }
        );
      }
      
      userId = adminUser._id;
      
      // For admin keys, we find the agent just by ID (no user restriction)
      // This is only for testing purposes
      agent = await Agent.findById(agentId);
      
      if (!agent) {
        return NextResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      }
      
      // Update agent information
      agent.lastSeen = new Date();
      agent.lastScan = new Date(scanTime || Date.now());
      await agent.save();
      
      console.log(`Processing certificates using admin key for agent: ${agent.name}`);
    } else {
      // Regular user API key
      const user = await User.findOne({ apiKey });
      
      if (!user) {
        return NextResponse.json(
          { error: 'Invalid API key' },
          { status: 401 }
        );
      }
      
      userId = user._id;
      
      // Find agent by ID and user ID (for regular users, enforce ownership)
      agent = await Agent.findOne({ 
        _id: agentId,
        userId: user._id 
      });
      
      if (!agent) {
        return NextResponse.json(
          { error: 'Agent not found or does not belong to this user' },
          { status: 404 }
        );
      }
      
      // Update agent information
      agent.lastSeen = new Date();
      agent.lastScan = new Date(scanTime || Date.now());
      await agent.save();
    }
    
    // Process certificates
    const results = {
      added: 0,
      updated: 0,
      skipped: 0,
      errors: 0
    };
    
    for (const cert of certificates) {
      try {
        // Calculate status based on expiry date
        const now = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);
        
        let status = 'active';
        if (new Date(cert.validTo) < now) {
          status = 'expired';
        } else if (new Date(cert.validTo) < thirtyDaysFromNow) {
          status = 'warning';
        }
        
        // Check if certificate already exists by domain and fingerprint
        const existingCert = await Certificate.findOne({
          domain: cert.domain,
          fingerprint: cert.fingerprint,
          createdBy: userId
        });
        
        if (existingCert) {
          // Update existing certificate
          existingCert.validFrom = cert.validFrom;
          existingCert.validTo = cert.validTo;
          existingCert.status = status;
          existingCert.server = cert.server || existingCert.server;
          existingCert.lastSeen = new Date();
          
          if (cert.certificateData) {
            existingCert.certificateData = cert.certificateData;
          }
          
          await existingCert.save();
          results.updated++;
        } else {
          // Get user's email and organization for the notification settings
          const user = await User.findById(userId).select('email organization');
          
          // Create new certificate
          const newCert = new Certificate({
            name: cert.name || cert.domain,
            domain: cert.domain,
            issuedBy: cert.issuedBy,
            issuedTo: cert.issuedTo,
            validFrom: cert.validFrom,
            validTo: cert.validTo,
            fingerprint: cert.fingerprint,
            status: status,
            notificationSettings: {
              enableNotifications: true,
              notifyDaysBefore: 30,
              notifyEmails: user ? [user.email] : []
            },
            server: cert.server,
            certificateContent: cert.certificateData ? JSON.stringify(cert.certificateData) : "Discovered by agent",
            certificateData: cert.certificateData || {},
            privateKeySecured: false,
            createdBy: userId,
            organization: user ? (user.organization || "") : ""
          });
          
          await newCert.save();
          results.added++;
        }
      } catch (certError) {
        console.error('Error processing certificate:', certError);
        results.errors++;
      }
    }
    
    // Create activity log
    await Activity.create({
      action: 'certificates_discovered',
      userId,
      details: {
        agentId: agent._id,
        agentName: agent.name,
        count: certificates.length,
        results,
        isAdminTest: isAdminKey
      },
      timestamp: new Date()
    });
    
    return NextResponse.json({
      status: 'success',
      message: 'Certificates processed successfully',
      results
    });
    
  } catch (error) {
    console.error('Error processing certificates:', error);
    return NextResponse.json(
      { error: 'Failed to process certificates', details: error.message },
      { status: 500 }
    );
  }
}
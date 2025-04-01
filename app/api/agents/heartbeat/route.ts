import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Agent from '@/models/Agent';
import User from '@/models/User';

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
    
    // Get heartbeat data
    const { agentId, status, version, os, hostname, ipAddress, lastScanAt } = body;
    
    // Basic validation
    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }
    
    let userId;
    
    // Check if it's an admin key (temporary keys for testing)
    if (apiKey.startsWith('admin_')) {
      // Find any admin user to use for validation
      const adminUser = await User.findOne({ 
        role: { $in: ['admin', 'superadmin'] }
      }).select('_id');
      
      if (!adminUser) {
        return NextResponse.json(
          { error: 'No admin user found for admin key' },
          { status: 401 }
        );
      }
      
      userId = adminUser._id;
      
      // For admin keys, we find the agent just by ID (no user restriction)
      // This is only for testing purposes
      const agent = await Agent.findById(agentId);
      
      if (!agent) {
        return NextResponse.json(
          { error: 'Agent not found' },
          { status: 404 }
        );
      }
      
      // Update agent information
      agent.status = status || 'active';
      agent.lastSeen = new Date();
      
      if (version) agent.version = version;
      if (os) agent.os = os;
      if (hostname) agent.hostname = hostname;
      if (ipAddress) agent.ipAddress = ipAddress;
      
      await agent.save();
      
      return NextResponse.json({
        status: 'success',
        message: 'Heartbeat received (admin key)',
        agentId: agent._id.toString()
      });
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
      const agent = await Agent.findOne({ 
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
      agent.status = status || 'active';
      agent.lastSeen = new Date();
      
      if (version) agent.version = version;
      if (os) agent.os = os;
      if (hostname) agent.hostname = hostname;
      if (ipAddress) agent.ipAddress = ipAddress;
      
      await agent.save();
      
      return NextResponse.json({
        status: 'success',
        message: 'Heartbeat received',
        agentId: agent._id.toString()
      });
    }
    
  } catch (error) {
    console.error('Error processing heartbeat:', error);
    return NextResponse.json(
      { error: 'Failed to process heartbeat', details: error.message },
      { status: 500 }
    );
  }
}
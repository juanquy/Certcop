import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Agent from '@/models/Agent';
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
    
    // Get agent registration data
    const { name, version, os, hostname, ipAddress, discoveryPaths, agentIdentifier } = body;
    
    // Basic validation
    if (!name) {
      return NextResponse.json(
        { error: 'Agent name is required' },
        { status: 400 }
      );
    }
    
    // Determine the user for this agent based on the API key
    let userId;
    let isAdminKey = false;
    
    // Check if it's an admin key (temporary keys for testing that start with admin_)
    if (apiKey.startsWith('admin_')) {
      isAdminKey = true;
      // Find any admin user to associate with this agent registration (for testing)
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
      console.log(`Using admin key for agent registration, associated with admin user ID: ${userId}`);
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
    }
    
    // Check if this agent already exists either by agentIdentifier or by hostname+userId
    const existingAgentQuery = agentIdentifier 
      ? { agentIdentifier, userId }
      : { hostname, userId };
    
    const existingAgent = await Agent.findOne(existingAgentQuery);
    
    if (existingAgent) {
      // Update the existing agent
      existingAgent.status = 'active';
      existingAgent.lastSeen = new Date();
      existingAgent.name = name || existingAgent.name;
      existingAgent.version = version || existingAgent.version;
      existingAgent.os = os || existingAgent.os;
      existingAgent.ipAddress = ipAddress || existingAgent.ipAddress;
      
      // If agent identifier wasn't previously set, set it now
      if (agentIdentifier && !existingAgent.agentIdentifier) {
        existingAgent.agentIdentifier = agentIdentifier;
      }
      
      if (discoveryPaths && discoveryPaths.length > 0) {
        existingAgent.discoveryPaths = discoveryPaths;
      }
      
      await existingAgent.save();
      
      // Log agent reconnection activity
      await Activity.create({
        action: 'agent_reconnected',
        userId,
        details: {
          agentId: existingAgent._id,
          agentName: existingAgent.name,
          hostname: existingAgent.hostname,
          ipAddress: existingAgent.ipAddress,
          isAdminTest: isAdminKey
        },
        timestamp: new Date()
      });
      
      return NextResponse.json({
        status: 'success',
        message: 'Agent updated successfully',
        agentId: existingAgent._id.toString()
      });
    }
    
    // Create a new agent
    const newAgent = new Agent({
      name,
      status: 'active',
      lastSeen: new Date(),
      version,
      os,
      hostname,
      ipAddress,
      agentIdentifier: agentIdentifier || `${hostname}_${Date.now()}`,
      discoveryEnabled: true,
      discoveryPaths: discoveryPaths || [],
      monitoringEnabled: true,
      userId: userId
    });
    
    await newAgent.save();
    
    // Log agent registration activity
    await Activity.create({
      action: 'agent_registered',
      userId,
      details: {
        agentId: newAgent._id,
        agentName: newAgent.name,
        hostname: newAgent.hostname,
        ipAddress: newAgent.ipAddress,
        isAdminTest: isAdminKey
      },
      timestamp: new Date()
    });
    
    return NextResponse.json({
      status: 'success',
      message: 'Agent registered successfully',
      agentId: newAgent._id.toString()
    });
    
  } catch (error) {
    console.error('Error registering agent:', error);
    return NextResponse.json(
      { error: 'Failed to register agent' },
      { status: 500 }
    );
  }
}
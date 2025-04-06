import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import { Agent } from '@/models/Agent';
import dbConnect from '@/lib/dbConnect';
import { Activity } from '@/models/Activity';

// API endpoint to disconnect/remove agents from the dashboard
export async function POST(req: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized. You must be logged in to disconnect agents.' },
        { status: 401 }
      );
    }

    // Only allow admin or agent owner to disconnect agents
    const isAdmin = session.user.role === 'admin' || session.user.role === 'superadmin';
    
    // Parse the request body
    const data = await req.json();
    const { agentId, reason } = data;
    
    if (!agentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Find the agent
    const agent = await Agent.findById(agentId);
    if (!agent) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      );
    }
    
    // Check if user has permission to disconnect this agent
    if (!isAdmin && agent.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to disconnect this agent.' },
        { status: 403 }
      );
    }
    
    // Update agent status to disconnected
    agent.status = 'disconnected';
    agent.lastDisconnectedAt = new Date();
    agent.disconnectReason = reason || 'Manual disconnect by user';
    await agent.save();
    
    // Record this activity
    await Activity.create({
      userId: session.user.id,
      action: 'agent_disconnected',
      details: {
        agentId: agent._id,
        agentName: agent.name,
        reason: reason || 'Manual disconnect by user'
      },
      timestamp: new Date()
    });
    
    return NextResponse.json({
      success: true,
      message: 'Agent disconnected successfully'
    });
    
  } catch (error) {
    console.error('Error disconnecting agent:', error);
    return NextResponse.json(
      { error: 'An error occurred while disconnecting the agent' },
      { status: 500 }
    );
  }
}

// API endpoint to get disconnection reasons
export async function GET() {
  try {
    // List of standard disconnection reasons
    const disconnectReasons = [
      { value: 'manual', label: 'Manual disconnection by administrator' },
      { value: 'uninstalled', label: 'Agent software uninstalled' },
      { value: 'replaced', label: 'Agent replaced by newer version' },
      { value: 'server_migration', label: 'Server migration' },
      { value: 'decommissioned', label: 'Server decommissioned' },
      { value: 'test_agent', label: 'Test agent no longer needed' },
      { value: 'other', label: 'Other reason' }
    ];
    
    return NextResponse.json({
      success: true,
      reasons: disconnectReasons
    });
    
  } catch (error) {
    console.error('Error fetching disconnect reasons:', error);
    return NextResponse.json(
      { error: 'An error occurred while fetching disconnect reasons' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import Agent from '@/models/Agent';
import User from '@/models/User';
import path from 'path';
import fs from 'fs';
import semver from 'semver';

// Define version information
const LATEST_VERSION = '1.0.1';
const AGENT_BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// Define available agent binaries
const AGENT_BINARIES = {
  'linux-amd64': '/agents/certcop-agent-linux-amd64',
  'windows-amd64': '/agents/certcop-agent-windows-amd64.exe',
};

export async function GET(req: NextRequest) {
  try {
    // Extract API key from headers
    const apiKey = req.headers.get('x-api-key');
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 401 }
      );
    }
    
    // Extract query parameters
    const searchParams = req.nextUrl.searchParams;
    const currentVersion = searchParams.get('version');
    const agentId = searchParams.get('agentId');
    const os = searchParams.get('os');
    const arch = searchParams.get('arch');
    
    // Basic validation
    if (!currentVersion || !agentId || !os || !arch) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }
    
    await dbConnect();
    
    // Find user by API key
    const user = await User.findOne({ apiKey });
    
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401 }
      );
    }
    
    // Find agent by ID and user ID
    const agent = await Agent.findOne({ 
      _id: agentId,
      userId: user._id 
    });
    
    if (!agent) {
      return NextResponse.json(
        { error: 'Agent not found' },
        { status: 404 }
      );
    }
    
    // Update agent information
    agent.lastSeen = new Date();
    await agent.save();
    
    // Check if there's a newer version available
    const updateAvailable = semver.gt(LATEST_VERSION, currentVersion);
    
    // Get the appropriate binary key
    const binaryKey = `${os}-${arch}`;
    const binaryPath = AGENT_BINARIES[binaryKey];
    
    // If update is available and we have a binary for this platform
    if (updateAvailable && binaryPath) {
      return NextResponse.json({
        available: true,
        latestVersion: LATEST_VERSION,
        downloadUrl: `${AGENT_BASE_URL}${binaryPath}`,
        releaseNotes: 'This update includes improved certificate scanning and better network range support.',
        mandatory: false,
      });
    }
    
    // No update available
    return NextResponse.json({
      available: false,
      latestVersion: LATEST_VERSION,
    });
    
  } catch (error) {
    console.error('Error checking for updates:', error);
    return NextResponse.json(
      { error: 'Failed to check for updates' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await dbConnect();
    
    // Authentication check
    // This endpoint should only be accessible by administrators
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }
    
    // Get update information from request
    const body = await req.json();
    const { version, platform, binaryFile, releaseNotes, mandatory } = body;
    
    // Basic validation
    if (!version || !platform || !binaryFile) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Validate version format using semver
    if (!semver.valid(version)) {
      return NextResponse.json(
        { error: 'Invalid version format. Use semantic versioning (e.g., 1.0.0)' },
        { status: 400 }
      );
    }
    
    // In a real implementation, you would:
    // 1. Save the binary file to a location on the server or cloud storage
    // 2. Update a database record with the new version information
    // 3. Return success response
    
    // For this example, we'll just return a success response
    return NextResponse.json({
      success: true,
      message: `Agent version ${version} for ${platform} has been registered`,
      updateInfo: {
        version,
        platform,
        releaseNotes: releaseNotes || '',
        mandatory: Boolean(mandatory),
        registeredAt: new Date().toISOString(),
      },
    });
    
  } catch (error) {
    console.error('Error registering agent update:', error);
    return NextResponse.json(
      { error: 'Failed to register agent update' },
      { status: 500 }
    );
  }
}
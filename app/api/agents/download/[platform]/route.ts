import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/options';
import path from 'path';
import fs from 'fs';

export async function GET(
  req: NextRequest,
  { params }: { params: { platform: string } }
) {
  try {
    // Get the platform parameter from the URL
    const { platform } = params;
    
    // Validate the platform
    if (!['linux-amd64', 'windows-amd64'].includes(platform)) {
      return NextResponse.json(
        { error: 'Invalid platform. Supported platforms: linux-amd64, windows-amd64' },
        { status: 400 }
      );
    }
    
    // Map platform to file name
    const fileName = platform === 'windows-amd64' 
      ? 'certcop-agent-windows-amd64.exe' 
      : 'certcop-agent-linux-amd64';
    
    // Get the file path
    const filePath = path.join(process.cwd(), 'public', 'agents', fileName);
    
    // Check if the file exists
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { error: 'Agent binary not found for this platform' },
        { status: 404 }
      );
    }
    
    // Read the file
    const fileBuffer = fs.readFileSync(filePath);
    
    // Set the content type based on the platform
    const contentType = platform === 'windows-amd64' 
      ? 'application/vnd.microsoft.portable-executable' 
      : 'application/octet-stream';
    
    // Set content disposition to force download
    const contentDisposition = `attachment; filename="${fileName}"`;
    
    // Return the file as a response
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentDisposition,
        'Content-Length': fileBuffer.length.toString(),
      },
    });
    
  } catch (error) {
    console.error('Error downloading agent binary:', error);
    return NextResponse.json(
      { error: 'Failed to download agent binary' },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { platform: string } }
) {
  try {
    // Check if user is an admin
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized. Only administrators can upload agent binaries.' },
        { status: 403 }
      );
    }
    
    // Get the platform parameter from the URL
    const { platform } = params;
    
    // Validate the platform
    if (!['linux-amd64', 'windows-amd64'].includes(platform)) {
      return NextResponse.json(
        { error: 'Invalid platform. Supported platforms: linux-amd64, windows-amd64' },
        { status: 400 }
      );
    }
    
    // Get the uploaded file from the form data
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file uploaded' },
        { status: 400 }
      );
    }
    
    // Map platform to file name
    const fileName = platform === 'windows-amd64' 
      ? 'certcop-agent-windows-amd64.exe' 
      : 'certcop-agent-linux-amd64';
    
    // Get the agents directory path
    const agentsDir = path.join(process.cwd(), 'public', 'agents');
    
    // Create the directory if it doesn't exist
    if (!fs.existsSync(agentsDir)) {
      fs.mkdirSync(agentsDir, { recursive: true });
    }
    
    // Set the file path
    const filePath = path.join(agentsDir, fileName);
    
    // Get the file buffer
    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Write the file to disk
    fs.writeFileSync(filePath, buffer);
    
    // Make the linux binary executable
    if (platform === 'linux-amd64') {
      fs.chmodSync(filePath, 0o755);
    }
    
    return NextResponse.json({
      success: true,
      message: `Agent binary for ${platform} has been uploaded successfully`,
      fileName,
      size: buffer.length,
    });
    
  } catch (error) {
    console.error('Error uploading agent binary:', error);
    return NextResponse.json(
      { error: 'Failed to upload agent binary' },
      { status: 500 }
    );
  }
}
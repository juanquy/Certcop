import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import crypto from 'crypto';

// Disable caching for this route
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

export async function POST(request: NextRequest) {
  try {
    console.log('[API] Processing file upload request');
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Make sure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    
    // Create uploads directory if it doesn't exist
    if (!existsSync(uploadsDir)) {
      console.log('[API] Creating uploads directory');
      await mkdir(uploadsDir, { recursive: true });
    }
    
    // Get file buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Generate a content hash to ensure cache uniqueness
    const hashSum = crypto.createHash('sha256');
    hashSum.update(buffer);
    const contentHash = hashSum.digest('hex').substring(0, 8);
    
    // Create a safe file name with timestamp and content hash to prevent duplicates
    const originalName = file.name;
    const timestamp = Date.now();
    const extension = originalName.split('.').pop();
    
    // Include both timestamp and content hash in filename
    const fileName = `${timestamp}-${contentHash}-${originalName.replace(/[^a-zA-Z0-9\-_.]/g, '_')}`;
    
    // Define the file path
    const filePath = path.join(uploadsDir, fileName);
    const publicPath = `/uploads/${fileName}`;
    
    console.log(`[API] Writing uploaded file to: ${filePath}`);
    console.log(`[API] Public path will be: ${publicPath}`);
    console.log(`[API] Content hash: ${contentHash}`);
    
    // Write file to uploads directory
    await writeFile(filePath, buffer);
    
    // Create the response with the file path and metadata
    const response = NextResponse.json({ 
      success: true, 
      filePath: publicPath,
      timestamp: timestamp,
      contentHash: contentHash,
      originalName: originalName,
      // Include a versioned URL that can be used to bust cache
      versionedPath: `${publicPath}?v=${contentHash}`
    });
    
    // Add aggressive cache control headers
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
    response.headers.set('Surrogate-Control', 'no-store');
    response.headers.set('Vary', '*');
    
    console.log('[API] File upload successful');
    return response;
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}
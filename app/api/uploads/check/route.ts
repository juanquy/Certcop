import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');

    if (!filePath) {
      return NextResponse.json({ error: 'No file path provided' }, { status: 400 });
    }

    // Ensure path is safe and within uploads directory
    const normalizedPath = path.normalize(filePath).replace(/^(\.\.(\/|\\|$))+/, '');
    
    if (normalizedPath.startsWith('/')) {
      // Absolute path provided (like /uploads/file.png)
      const fullPath = path.join(process.cwd(), 'public', normalizedPath);
      const exists = await fileExists(fullPath);
      
      if (exists) {
        const stats = await fs.stat(fullPath);
        return NextResponse.json({
          exists: true,
          path: normalizedPath,
          fullPath: fullPath,
          size: stats.size,
          lastModified: stats.mtime,
        });
      }
      
      return NextResponse.json({
        exists: false,
        path: normalizedPath,
        fullPath: fullPath,
      });
    } else {
      // Relative path provided (like filename.png)
      const uploadsPath = path.join(process.cwd(), 'public', 'uploads', normalizedPath);
      const exists = await fileExists(uploadsPath);
      
      if (exists) {
        const stats = await fs.stat(uploadsPath);
        return NextResponse.json({
          exists: true,
          path: `/uploads/${normalizedPath}`,
          fullPath: uploadsPath,
          size: stats.size,
          lastModified: stats.mtime,
        });
      }
      
      return NextResponse.json({
        exists: false,
        path: `/uploads/${normalizedPath}`,
        fullPath: uploadsPath,
      });
    }
  } catch (error) {
    console.error('Error checking file:', error);
    return NextResponse.json({ error: 'Failed to check file' }, { status: 500 });
  }
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await fs.access(path);
    return true;
  } catch {
    return false;
  }
}

// GET all uploaded files
export async function POST() {
  try {
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    
    try {
      await fs.access(uploadsDir);
    } catch {
      // Create uploads directory if it doesn't exist
      await fs.mkdir(uploadsDir, { recursive: true });
      return NextResponse.json({ files: [] });
    }
    
    const files = await fs.readdir(uploadsDir);
    
    const fileDetails = await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(uploadsDir, file);
        const stats = await fs.stat(filePath);
        
        return {
          name: file,
          path: `/uploads/${file}`,
          size: stats.size,
          lastModified: stats.mtime,
        };
      })
    );
    
    return NextResponse.json({ files: fileDetails });
  } catch (error) {
    console.error('Error listing uploaded files:', error);
    return NextResponse.json({ error: 'Failed to list files' }, { status: 500 });
  }
}
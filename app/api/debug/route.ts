import { NextRequest, NextResponse } from 'next/server';
import AppSetting from '@/models/AppSetting';
import dbConnect from '@/lib/dbConnect';
import fs from 'fs/promises';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    // Connect to database
    await dbConnect();
    
    // Get the current settings
    const landingPageSettings = await AppSetting.getByCategory('landingPage');
    
    // Check if files exist on disk
    const fileExistsCheck = async (filePath: string) => {
      if (!filePath) return { exists: false, path: null };
      
      try {
        // Remove query parameters if any
        const cleanPath = filePath.split('?')[0];
        // If it's a relative path starting with /uploads, make it absolute
        const fullPath = cleanPath.startsWith('/uploads')
          ? path.join(process.cwd(), 'public', cleanPath)
          : cleanPath;
          
        await fs.access(fullPath);
        const stats = await fs.stat(fullPath);
        
        return {
          exists: true,
          path: cleanPath,
          fullPath,
          size: stats.size,
          lastModified: stats.mtime,
        };
      } catch (error) {
        return { exists: false, path: filePath };
      }
    };
    
    // Check logo and hero image
    let logoCheck = { exists: false, path: null };
    let heroCheck = { exists: false, path: null };
    
    if (landingPageSettings?.settings?.appearance) {
      const appearance = landingPageSettings.settings.appearance;
      
      if (appearance.logoUrl) {
        logoCheck = await fileExistsCheck(appearance.logoUrl);
      }
      
      if (appearance.heroImageUrl) {
        heroCheck = await fileExistsCheck(appearance.heroImageUrl);
      }
    }
    
    // List all files in uploads directory
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    let uploadedFiles = [];
    
    try {
      const files = await fs.readdir(uploadsDir);
      
      uploadedFiles = await Promise.all(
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
    } catch (error) {
      console.error('Error reading uploads directory:', error);
    }
    
    return NextResponse.json({
      landingPageSettings: landingPageSettings,
      logos: {
        current: landingPageSettings?.settings?.appearance?.logoUrl,
        fileExists: logoCheck,
      },
      heroImages: {
        current: landingPageSettings?.settings?.appearance?.heroImageUrl,
        fileExists: heroCheck,
      },
      uploads: {
        directory: uploadsDir,
        files: uploadedFiles,
      },
    });
  } catch (error) {
    console.error('Error in debug endpoint:', error);
    return NextResponse.json({ error: 'Debug check failed' }, { status: 500 });
  }
}
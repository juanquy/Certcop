import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import AppSetting from '@/models/AppSetting';

// GET route to retrieve SMTP settings
export async function GET(req: NextRequest) {
  try {
    // Check user authentication
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Admins only
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Connect to database
    await dbConnect();

    // Get SMTP settings
    const smtpSettings = await AppSetting.getByCategory('smtp');

    // Return settings (null if not configured)
    return NextResponse.json({
      settings: smtpSettings?.settings || null,
    });
  } catch (error) {
    console.error('Error retrieving SMTP settings:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve SMTP settings' },
      { status: 500 }
    );
  }
}

// POST route to update SMTP settings
export async function POST(req: NextRequest) {
  try {
    // Check user authentication
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Admins only
    if (session.user.role !== 'admin' && session.user.role !== 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse request body
    const smtpConfig = await req.json();

    // Check if the user is clearing email settings (all fields empty)
    const isClearing = 
      !smtpConfig.method || 
      (smtpConfig.method === 'smtp' && 
        !smtpConfig.server && 
        (!smtpConfig.port || smtpConfig.port === 587) && // Default port or empty
        !smtpConfig.username && 
        (!smtpConfig.password || smtpConfig.password === undefined)
      ) ||
      (smtpConfig.method === 'sendmail' && !smtpConfig.sendmailPath) ||
      (smtpConfig.method === 'postfix' && !smtpConfig.postfixPath);
    
    // Validate required fields based on method, if not intentionally clearing settings
    if (!isClearing) {
      const method = smtpConfig.method || 'smtp';
      
      if (method === 'smtp' && (!smtpConfig.server || !smtpConfig.port || !smtpConfig.username || (!smtpConfig.password && smtpConfig.password !== undefined))) {
        return NextResponse.json(
          { error: 'Missing required SMTP settings' },
          { status: 400 }
        );
      } else if (method === 'sendmail' && !smtpConfig.sendmailPath) {
        return NextResponse.json(
          { error: 'Missing required Sendmail path' },
          { status: 400 }
        );
      } else if (method === 'postfix' && !smtpConfig.postfixPath) {
        return NextResponse.json(
          { error: 'Missing required Postfix path' },
          { status: 400 }
        );
      }
    }

    // Connect to database
    await dbConnect();

    // Get existing settings to retain password if not provided
    if (smtpConfig.password === undefined) {
      const existingSettings = await AppSetting.getByCategory('smtp');
      if (existingSettings?.settings?.password) {
        smtpConfig.password = existingSettings.settings.password;
      }
    }

    // Update SMTP settings
    await AppSetting.updateByCategory('smtp', smtpConfig, session.user.id);

    return NextResponse.json({
      message: 'SMTP settings updated successfully',
    });
  } catch (error) {
    console.error('Error updating SMTP settings:', error);
    return NextResponse.json(
      { error: 'Failed to update SMTP settings' },
      { status: 500 }
    );
  }
}
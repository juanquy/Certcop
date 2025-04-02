import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';
import AppSetting from '@/models/AppSetting';
import nodemailer from 'nodemailer';

// POST route to test SMTP connection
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

    // Get existing settings if password not provided
    if (smtpConfig.password === undefined) {
      await dbConnect();
      const existingSettings = await AppSetting.getByCategory('smtp');
      if (existingSettings?.settings?.password) {
        smtpConfig.password = existingSettings.settings.password;
      }
    }

    // Validate config based on method
    const method = smtpConfig.method || 'smtp';
    let transporter;
    
    if (method === 'smtp') {
      // Validate SMTP config
      if (!smtpConfig.server || !smtpConfig.port || !smtpConfig.username || !smtpConfig.password) {
        return NextResponse.json(
          { error: 'Missing required SMTP settings' },
          { status: 400 }
        );
      }
      
      // Create SMTP transporter
      transporter = nodemailer.createTransport({
        host: smtpConfig.server,
        port: Number(smtpConfig.port),
        secure: Boolean(smtpConfig.secure),
        auth: {
          user: smtpConfig.username,
          pass: smtpConfig.password,
        },
        tls: {
          rejectUnauthorized: false // Allow self-signed certificates for testing
        }
      });
    } else if (method === 'sendmail') {
      // Validate Sendmail config
      if (!smtpConfig.sendmailPath) {
        return NextResponse.json(
          { error: 'Missing required Sendmail path' },
          { status: 400 }
        );
      }
      
      // Create Sendmail transporter
      transporter = nodemailer.createTransport({
        sendmail: true,
        path: smtpConfig.sendmailPath,
        newline: 'unix'
      });
    } else if (method === 'postfix') {
      // Validate Postfix config
      if (!smtpConfig.postfixPath) {
        return NextResponse.json(
          { error: 'Missing required Postfix path' },
          { status: 400 }
        );
      }
      
      // Create Postfix transporter (similar to sendmail)
      transporter = nodemailer.createTransport({
        sendmail: true,
        path: smtpConfig.postfixPath,
        newline: 'unix'
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid mail method' },
        { status: 400 }
      );
    }

    // Verify connection configuration
    await transporter.verify();

    return NextResponse.json({
      success: true,
      message: 'SMTP connection successful',
    });
  } catch (error: any) {
    console.error('SMTP test failed:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: `SMTP test failed: ${error.message || 'Unknown error'}`,
        error: error.message
      },
      { status: 500 }
    );
  }
}
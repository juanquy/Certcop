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
    const testRecipient = smtpConfig.testEmail || session.user.email;
    const sendTestEmail = smtpConfig.sendTestEmail === true;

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
      // Validate Postfix config - We use sendmail for Postfix
      if (!smtpConfig.postfixPath) {
        return NextResponse.json(
          { error: 'Missing required Postfix path' },
          { status: 400 }
        );
      }
      
      // Postfix actually uses the sendmail binary for mail submission
      // So we configure nodemailer to use sendmail with the appropriate flags
      const fromEmail = smtpConfig.fromEmail || 'noreply@certcop.freshbeats.ai';
      transporter = nodemailer.createTransport({
        sendmail: true,
        path: '/usr/sbin/sendmail', // Always use sendmail, not postfix binary
        args: ['-f', fromEmail],
        newline: 'unix'
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid mail method' },
        { status: 400 }
      );
    }

    // Verify connection configuration with enhanced error handling
    try {
      // For SMTP, we can use the verify method
      if (method === 'smtp') {
        await transporter.verify();
      } else if (method === 'sendmail' || method === 'postfix') {
        // For sendmail/postfix, we'll check if the binary exists
        const { execSync } = require('child_process');
        const path = method === 'sendmail' 
          ? smtpConfig.sendmailPath || '/usr/sbin/sendmail'
          : smtpConfig.postfixPath || '/usr/sbin/sendmail';
          
        // Just check if the binary exists
        const checkResult = execSync(`ls -la ${path}`).toString();
        console.log(`${method.toUpperCase()} binary exists:`, checkResult);
      }
      
      console.log(`${method.toUpperCase()} connection verified successfully`);
    } catch (verifyError) {
      console.error(`Error verifying ${method} connection:`, verifyError);
      throw verifyError;
    }
    
    // If just testing connection without sending, return here
    if (!sendTestEmail) {
      return NextResponse.json({
        success: true,
        message: 'Email server connection successful',
        details: `${method.toUpperCase()} configuration verified`
      });
    }
    
    // Send test email
    const fromName = smtpConfig.fromName || 'CertCop';
    const fromEmail = smtpConfig.fromEmail || (method === 'smtp' ? smtpConfig.username : 'noreply@certcop.com');
    
    // Get configuration details for the email content
    let configDetails = '';
    
    switch (method) {
      case 'smtp':
        configDetails = `SMTP Server: ${smtpConfig.server}
Port: ${smtpConfig.port}
Secure: ${Boolean(smtpConfig.secure) ? 'Yes' : 'No'}
Username: ${smtpConfig.username}`;
        break;
      case 'sendmail':
        configDetails = `Method: Sendmail
Path: ${smtpConfig.sendmailPath}`;
        break;
      case 'postfix':
        configDetails = `Method: Postfix
Path: ${smtpConfig.postfixPath}`;
        break;
    }
    
    // Generate HTML and text content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="color: #3b82f6;">CertCop Email Test</h1>
        </div>
        <p>This is a test email from CertCop to verify your email configuration.</p>
        <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
          <p><strong>From:</strong> ${fromEmail}</p>
          
          <div style="margin-top: 15px; border-top: 1px solid #e0e0e0; padding-top: 15px;">
            <p><strong>Configuration:</strong></p>
            ${method === 'smtp' ? `
            <p>SMTP Server: ${smtpConfig.server}</p>
            <p>Port: ${smtpConfig.port}</p>
            <p>Secure: ${Boolean(smtpConfig.secure) ? 'Yes' : 'No'}</p>
            <p>Username: ${smtpConfig.username}</p>
            ` : method === 'sendmail' ? `
            <p>Method: Sendmail</p>
            <p>Path: ${smtpConfig.sendmailPath}</p>
            ` : `
            <p>Method: Postfix</p>
            <p>Path: ${smtpConfig.postfixPath}</p>
            `}
          </div>
        </div>
        <p>If you received this email, your email settings are correctly configured.</p>
        <hr style="border: 0; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
        <p style="color: #6b7280; font-size: 12px;">CertCop Team</p>
      </div>
    `;
    
    const textContent = `This is a test email from CertCop to verify your email configuration.
      
Timestamp: ${new Date().toISOString()}
From: ${fromEmail}

Configuration:
${configDetails}
      
If you received this email, your email settings are correctly configured.
      
—
CertCop Team`;
    
    let mailResult;
    
    // SIMPLE DIRECT APPROACH FOR SENDMAIL/POSTFIX
    if (method === 'sendmail' || method === 'postfix') {
      try {
        // Use direct sendmail command for reliability
        const fs = require('fs');
        const os = require('os');
        const path = require('path');
        const { execSync } = require('child_process');
        
        // Create temp file
        const tempFile = path.join(os.tmpdir(), `certcop-test-email-${Date.now()}.txt`);
        
        // Prepare raw email
        const rawEmail = `From: ${fromName} <${fromEmail}>
To: ${testRecipient}
Subject: CertCop Email Test
Content-Type: text/html; charset=utf-8
MIME-Version: 1.0

${htmlContent}`;
        
        // Write to file
        fs.writeFileSync(tempFile, rawEmail);
        
        // Send using sendmail directly
        console.log('Sending test email via direct sendmail command');
        execSync(`/usr/sbin/sendmail -t < ${tempFile}`);
        
        // Create mock result
        mailResult = {
          messageId: `direct-sendmail-${Date.now()}@certcop.freshbeats.ai`,
          response: 'Email sent via direct sendmail command'
        };
        
        console.log('Test email sent successfully via sendmail');
        
        // Clean up
        fs.unlinkSync(tempFile);
      } catch (error) {
        console.error('Direct sendmail command failed:', error);
        
        // Try using nodemailer as fallback
        try {
          mailResult = await transporter.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: testRecipient,
            subject: "CertCop Email Test",
            text: textContent,
            html: htmlContent
          });
          console.log('Test email sent via nodemailer fallback');
        } catch (nodeMailerError) {
          console.error('Nodemailer fallback also failed:', nodeMailerError);
          throw error; // Re-throw original error
        }
      }
    } else {
      // For SMTP, use nodemailer
      mailResult = await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: testRecipient,
        subject: "CertCop Email Test",
        text: textContent,
        html: htmlContent
      });
      console.log('Test email sent via SMTP with message ID:', mailResult.messageId);
    }

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully',
      details: {
        messageId: mailResult.messageId,
        recipient: testRecipient,
        method: method
      }
    });
  } catch (error: any) {
    console.error('Email test failed:', error);
    
    // Enhance error message for sendmail/postfix errors
    let errorMessage = error.message || 'Unknown error';
    if (method === 'sendmail' || method === 'postfix') {
      if (error.code === 'EACCES') {
        errorMessage = `Permission denied accessing ${method === 'sendmail' ? smtpConfig.sendmailPath : smtpConfig.postfixPath}. Ensure Node.js has execute permissions.`;
      } else if (error.code === 'ENOENT') {
        errorMessage = `${method === 'sendmail' ? 'Sendmail' : 'Postfix'} path not found: ${method === 'sendmail' ? smtpConfig.sendmailPath : smtpConfig.postfixPath}`;
      } else if (error.stderr) {
        errorMessage = `${error.message}. Error output: ${error.stderr}`;
      }
    }
    
    return NextResponse.json(
      { 
        success: false, 
        message: `Email test failed: ${errorMessage}`,
        error: error.message,
        details: error
      },
      { status: 500 }
    );
  }
}
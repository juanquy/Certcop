import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import AppSetting from '@/models/AppSetting';
import nodemailer from 'nodemailer';
import Activity from '@/models/Activity';

export async function POST(req: NextRequest) {
  try {
    // Parse request body - handle both form data and JSON
    let firstName, lastName, email, company, subject, message;
    
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      // For fetch API calls with JSON
      const formData = await req.json();
      ({ firstName, lastName, email, company, subject, message } = formData);
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      // For traditional form submissions
      const formData = await req.formData();
      firstName = formData.get("firstName") as string;
      lastName = formData.get("lastName") as string;
      email = formData.get("email") as string;
      company = formData.get("company") as string;
      subject = formData.get("subject") as string;
      message = formData.get("message") as string;
    } else {
      return NextResponse.json(
        { error: 'Unsupported content type' },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!firstName || !lastName || !email || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Get SMTP settings
    const smtpSettings = await AppSetting.getByCategory('smtp');
    
    if (!smtpSettings?.settings) {
      console.error('Error: SMTP not configured for contact form');
      // Still log the contact attempt even if SMTP is not configured
      await Activity.create({
        type: 'contact_form',
        message: `Contact form submission from ${firstName} ${lastName}`,
        description: `Email: ${email}, Company: ${company || 'N/A'}, Subject: ${subject || 'N/A'}, Message: ${message}`,
        createdBy: null
      });
      
      return NextResponse.json(
        { 
          success: true, 
          message: 'Your message has been received. We will contact you soon.',
          warning: 'Email delivery is not configured, but your message was logged.'
        }
      );
    }

    // Configure email transporter based on method
    let transporter;
    const method = smtpSettings.settings.method || 'smtp';
    
    if (method === 'smtp') {
      transporter = nodemailer.createTransport({
        host: smtpSettings.settings.server,
        port: Number(smtpSettings.settings.port),
        secure: Boolean(smtpSettings.settings.secure),
        auth: {
          user: smtpSettings.settings.username,
          pass: smtpSettings.settings.password,
        },
        tls: {
          rejectUnauthorized: false
        }
      });
    } else if (method === 'sendmail') {
      transporter = nodemailer.createTransport({
        sendmail: true,
        path: smtpSettings.settings.sendmailPath || '/usr/sbin/sendmail',
        newline: 'unix'
      });
    } else if (method === 'postfix') {
      const fromEmail = smtpSettings.settings.fromEmail || 'noreply@certcop.freshbeats.ai';
      transporter = nodemailer.createTransport({
        sendmail: true,
        path: '/usr/sbin/sendmail',
        args: ['-f', fromEmail],
        newline: 'unix'
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid mail configuration' },
        { status: 500 }
      );
    }

    // Format email content
    const fromName = smtpSettings.settings.fromName || 'CertCop Contact Form';
    const fromEmail = smtpSettings.settings.fromEmail || (method === 'smtp' ? smtpSettings.settings.username : 'noreply@certcop.freshbeats.ai');
    
    // Create HTML content
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #0066CC; color: white; padding: 15px; text-align: center;">
          <h2>New Contact Form Submission</h2>
        </div>
        <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
          <p><strong>Name:</strong> ${firstName} ${lastName}</p>
          <p><strong>Email:</strong> ${email}</p>
          ${company ? `<p><strong>Company:</strong> ${company}</p>` : ''}
          ${subject ? `<p><strong>Subject:</strong> ${subject}</p>` : ''}
          <p><strong>Message:</strong></p>
          <p style="padding: 15px; background-color: #f5f5f5; border-left: 3px solid #0066CC;">${message.replace(/\n/g, '<br>')}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
        </div>
        <div style="padding: 10px; background-color: #f5f5f5; font-size: 12px; text-align: center; color: #666;">
          <p>This is an automated message from the CertCop contact form.</p>
        </div>
      </div>
    `;

    // Send email
    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: 'sales@freshbeats.ai',
      subject: `Contact Form: ${subject || 'New Message from CertCop Website'}`,
      html: htmlContent,
      text: `New Contact Form Submission\n\nName: ${firstName} ${lastName}\nEmail: ${email}\n${company ? `Company: ${company}\n` : ''}${subject ? `Subject: ${subject}\n` : ''}\nMessage: ${message}\n\nTime: ${new Date().toLocaleString()}`
    });

    // Log the contact form submission
    await Activity.create({
      type: 'contact_form',
      message: `Contact form submission from ${firstName} ${lastName}`,
      description: `Email: ${email}, Company: ${company || 'N/A'}, Subject: ${subject || 'N/A'}, Message: ${message}`,
      createdBy: null
    });

    // If it's a form submission, redirect to success page
    if (contentType.includes("application/x-www-form-urlencoded")) {
      // For traditional form submissions, redirect to contact page with success parameter
      return NextResponse.redirect(new URL('/contact?success=true', req.url));
    } else {
      // For API requests, return JSON
      return NextResponse.json({
        success: true,
        message: 'Your message has been sent successfully. We will contact you soon.'
      });
    }
  } catch (error: any) {
    console.error('Error processing contact form:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to send your message. Please try again later.',
        error: error.message
      },
      { status: 500 }
    );
  }
}
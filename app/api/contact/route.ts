import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import AppSetting from '@/models/AppSetting';
import nodemailer from 'nodemailer';
import Activity from '@/models/Activity';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { exec } from 'child_process';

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
        type: 'system_event',
        message: `Contact form submission from ${firstName} ${lastName}`,
        description: `Email: ${email}, Company: ${company || 'N/A'}, Subject: ${subject || 'N/A'}, Message: ${message}`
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

    // Send email with detailed error handling and verbose logging
    console.log('Sending email notification to sales@freshbeats.ai...');
    console.log('Using email method:', method);
    
    // SIMPLE APPROACH: Use the command line for sendmail/postfix
    if (method === 'sendmail' || method === 'postfix') {
      try {
        const { execSync } = require('child_process');
        const fs = require('fs');
        const os = require('os');
        
        // Create temporary email file
        const tempFile = path.join(os.tmpdir(), `certcop-email-${Date.now()}.txt`);
        
        // Create email content
        const emailContent = `From: ${fromName} <${fromEmail}>
To: sales@freshbeats.ai
Subject: Contact Form: ${subject || 'New Message from CertCop Website'}
Content-Type: text/html; charset=utf-8
MIME-Version: 1.0

${htmlContent}`;
        
        // Write to file
        fs.writeFileSync(tempFile, emailContent);
        
        // Send via sendmail
        console.log('Sending email via direct sendmail command');
        execSync(`/usr/sbin/sendmail -t < ${tempFile}`);
        console.log('Email sent successfully via sendmail command line');
        
        // Also try to send a confirmation email to the user
        try {
          const userConfirmationHTML = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background-color: #0066CC; color: white; padding: 15px; text-align: center;">
                <h2>Thank You for Contacting CertCop</h2>
              </div>
              <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
                <p>Dear ${firstName} ${lastName},</p>
                <p>Thank you for reaching out to us. We have received your message and will get back to you as soon as possible.</p>
                <p>Here's a copy of your message:</p>
                <p style="padding: 15px; background-color: #f5f5f5; border-left: 3px solid #0066CC;">${message.replace(/\n/g, '<br>')}</p>
                <p>Best regards,<br>The CertCop Team</p>
              </div>
              <div style="padding: 10px; background-color: #f5f5f5; font-size: 12px; text-align: center; color: #666;">
                <p>This is an automated confirmation. Please do not reply to this email.</p>
              </div>
            </div>
          `;
          
          // Create confirmation email file
          const userTempFile = path.join(os.tmpdir(), `certcop-user-email-${Date.now()}.txt`);
          
          // Create email content
          const userEmailContent = `From: ${fromName} <${fromEmail}>
To: ${email}
Subject: Thank You for Contacting CertCop
Content-Type: text/html; charset=utf-8
MIME-Version: 1.0

${userConfirmationHTML}`;
          
          // Write to file
          fs.writeFileSync(userTempFile, userEmailContent);
          
          // Send via sendmail
          console.log('Sending confirmation email to user via sendmail command');
          execSync(`/usr/sbin/sendmail -t < ${userTempFile}`);
          console.log('Confirmation email sent successfully via sendmail command line');
          
          // Clean up
          fs.unlinkSync(userTempFile);
        } catch (userEmailError) {
          console.error('Failed to send confirmation email to user:', userEmailError);
        }
        
        // Clean up
        fs.unlinkSync(tempFile);
      } catch (cmdError) {
        console.error('Failed to send email via command line:', cmdError);
        // Try with nodemailer as fallback
        try {
          const mailResult = await transporter.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: 'sales@freshbeats.ai',
            subject: `Contact Form: ${subject || 'New Message from CertCop Website'}`,
            html: htmlContent,
            text: `New Contact Form Submission\n\nName: ${firstName} ${lastName}\nEmail: ${email}\n${company ? `Company: ${company}\n` : ''}${subject ? `Subject: ${subject}\n` : ''}\nMessage: ${message}\n\nTime: ${new Date().toLocaleString()}`
          });
          console.log('Email sent via nodemailer fallback with message ID:', mailResult.messageId);
        } catch (nodeMailerError) {
          console.error('Nodemailer fallback also failed:', nodeMailerError);
          // Continue anyway - we'll still log the contact form submission
        }
      }
    } else {
      // For SMTP, use nodemailer as usual
      try {
        const mailResult = await transporter.sendMail({
          from: `"${fromName}" <${fromEmail}>`,
          to: 'sales@freshbeats.ai',
          subject: `Contact Form: ${subject || 'New Message from CertCop Website'}`,
          html: htmlContent,
          text: `New Contact Form Submission\n\nName: ${firstName} ${lastName}\nEmail: ${email}\n${company ? `Company: ${company}\n` : ''}${subject ? `Subject: ${subject}\n` : ''}\nMessage: ${message}\n\nTime: ${new Date().toLocaleString()}`
        });
        
        console.log('Email sent successfully to sales@freshbeats.ai with message ID:', mailResult.messageId);
        
        // Also send confirmation email to user
        try {
          const userConfirmationHTML = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background-color: #0066CC; color: white; padding: 15px; text-align: center;">
                <h2>Thank You for Contacting CertCop</h2>
              </div>
              <div style="padding: 20px; border: 1px solid #ddd; border-top: none;">
                <p>Dear ${firstName} ${lastName},</p>
                <p>Thank you for reaching out to us. We have received your message and will get back to you as soon as possible.</p>
                <p>Here's a copy of your message:</p>
                <p style="padding: 15px; background-color: #f5f5f5; border-left: 3px solid #0066CC;">${message.replace(/\n/g, '<br>')}</p>
                <p>Best regards,<br>The CertCop Team</p>
              </div>
              <div style="padding: 10px; background-color: #f5f5f5; font-size: 12px; text-align: center; color: #666;">
                <p>This is an automated confirmation. Please do not reply to this email.</p>
              </div>
            </div>
          `;
          
          const userConfirmationResult = await transporter.sendMail({
            from: `"${fromName}" <${fromEmail}>`,
            to: email,
            subject: 'Thank You for Contacting CertCop',
            html: userConfirmationHTML,
            text: `Thank You for Contacting CertCop\n\nDear ${firstName} ${lastName},\n\nThank you for reaching out to us. We have received your message and will get back to you as soon as possible.\n\nHere's a copy of your message:\n\n${message}\n\nBest regards,\nThe CertCop Team`
          });
          
          console.log('Confirmation email sent to user with message ID:', userConfirmationResult.messageId);
        } catch (userEmailError) {
          console.error('Failed to send confirmation email to user:', userEmailError);
        }
      } catch (emailError) {
        console.error('Failed to send email to sales@freshbeats.ai:', emailError);
        console.error('Error details:', emailError.message);
        
        if (emailError.stack) {
          console.error('Stack trace:', emailError.stack);
        }
        
        // Try a direct shell command as fallback for SMTP issues
        try {
          const { execSync } = require('child_process');
          const tempFile = path.join(os.tmpdir(), `certcop-email-${Date.now()}.txt`);
          
          // Create email content
          const emailContent = `From: ${fromName} <${fromEmail}>
To: sales@freshbeats.ai
Subject: Contact Form: ${subject || 'New Message from CertCop Website'}
Content-Type: text/html; charset=utf-8
MIME-Version: 1.0

${htmlContent}`;
          
          // Write to file
          fs.writeFileSync(tempFile, emailContent);
          
          // Send via sendmail
          console.log('Attempting SMTP fallback via sendmail command');
          execSync(`/usr/sbin/sendmail -t < ${tempFile}`);
          console.log('Email sent successfully via fallback sendmail command');
          
          // Clean up
          fs.unlinkSync(tempFile);
        } catch (fallbackError) {
          console.error('Fallback email delivery also failed:', fallbackError);
        }
      }
    }

    // Log the contact form submission
    await Activity.create({
      type: 'system_event',
      message: `Contact form submission from ${firstName} ${lastName}`,
      description: `Email: ${email}, Company: ${company || 'N/A'}, Subject: ${subject || 'N/A'}, Message: ${message}`
    });

    // If it's a form submission, redirect to success page
    if (contentType.includes("application/x-www-form-urlencoded")) {
      // For traditional form submissions, redirect to contact page with success parameter
      // Use an absolute URL that works from both server and client side
      // First try to get the host from the request
      const host = req.headers.get("host") || "192.168.200.137:3000";
      // Always use HTTP in development environment
      const protocol = "http";
      
      console.log(`Redirecting to ${protocol}://${host}/contact?success=true`);
      return NextResponse.redirect(`${protocol}://${host}/contact?success=true`);
    } else {
      // For API requests, return JSON
      return NextResponse.json({
        success: true,
        message: 'Your message has been sent successfully. We will contact you soon.'
      });
    }
  } catch (error: any) {
    console.error('Error processing contact form:', error);
    
    // For form submissions, redirect to the contact page with an error parameter
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      // Use an absolute URL that works from both server and client side
      const host = req.headers.get("host") || "192.168.200.137:3000";
      // Always use HTTP in development environment
      const protocol = "http";
      
      console.log(`Redirecting to ${protocol}://${host}/contact?error=true`);
      return NextResponse.redirect(`${protocol}://${host}/contact?error=true`);
    }
    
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
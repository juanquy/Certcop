import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import PaymentSetting from '@/models/PaymentSetting';
import crypto from 'crypto';
import axios from 'axios';
import Activity from '@/models/Activity';

// PayPal webhook signature verification
async function verifyPayPalWebhookSignature(
  body: string,
  headers: Headers,
  webhookId: string,
  sandboxMode: boolean
) {
  try {
    // Get the PayPal settings
    await dbConnect();
    const paymentSettings = await PaymentSetting.getPaymentSettings();
    
    if (!paymentSettings || !paymentSettings.paypal) {
      throw new Error('PayPal settings not configured');
    }
    
    const { clientId, clientSecret } = paymentSettings.paypal;
    
    if (!clientId || !clientSecret) {
      throw new Error('PayPal credentials missing');
    }
    
    // Get access token from PayPal
    const authEndpoint = sandboxMode 
      ? 'https://api-m.sandbox.paypal.com/v1/oauth2/token'
      : 'https://api-m.paypal.com/v1/oauth2/token';
    
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    
    const tokenResponse = await axios({
      method: 'post',
      url: authEndpoint,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      data: 'grant_type=client_credentials'
    });
    
    const accessToken = tokenResponse.data.access_token;
    
    // Clean webhook ID (remove any whitespace)
    const cleanWebhookId = webhookId.trim();
    if (cleanWebhookId !== webhookId) {
      console.log(`Cleaned webhook ID from "${webhookId}" to "${cleanWebhookId}"`);
    }
    
    // Verify webhook signature
    const verifyEndpoint = sandboxMode
      ? 'https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature'
      : 'https://api-m.paypal.com/v1/notifications/verify-webhook-signature';
    
    const verificationData = {
      auth_algo: headers.get('paypal-auth-algo'),
      cert_url: headers.get('paypal-cert-url'),
      transmission_id: headers.get('paypal-transmission-id'),
      transmission_sig: headers.get('paypal-transmission-sig'),
      transmission_time: headers.get('paypal-transmission-time'),
      webhook_id: cleanWebhookId,
      webhook_event: JSON.parse(body)
    };
    
    // Log verification request for debugging
    console.log('Verifying webhook with data:', {
      auth_algo: verificationData.auth_algo,
      cert_url: verificationData.cert_url,
      transmission_id: verificationData.transmission_id,
      transmission_time: verificationData.transmission_time,
      webhook_id: cleanWebhookId,
      event_type: verificationData.webhook_event.event_type
    });
    
    try {
      const verificationResponse = await axios({
        method: 'post',
        url: verifyEndpoint,
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        data: verificationData
      });
      
      console.log('Verification response:', verificationResponse.data);
      return verificationResponse.data.verification_status === 'SUCCESS';
    } catch (verificationError) {
      console.error('Verification request failed:', verificationError.message);
      
      // Log detailed error response
      if (verificationError.response) {
        console.error('Verification error status:', verificationError.response.status);
        console.error('Verification error data:', JSON.stringify(verificationError.response.data, null, 2));
        
        // Check if the error is related to the webhook ID
        const errorData = verificationError.response.data;
        if (errorData && errorData.name === 'INVALID_RESOURCE_ID') {
          throw new Error(`Invalid webhook ID: ${cleanWebhookId}. Make sure it matches the webhook ID from PayPal Dashboard.`);
        }
      }
      
      // Re-throw the error to be caught by the outer catch block
      throw verificationError;
    }
  } catch (error) {
    console.error('PayPal webhook signature verification failed:', error);
    return false;
  }
}

// Process different PayPal webhook event types
async function processPayPalEvent(event: any) {
  const eventType = event.event_type;
  const resource = event.resource;
  
  await dbConnect();
  
  // Log the event
  await Activity.create({
    type: 'payment_webhook',
    action: eventType,
    details: {
      provider: 'paypal',
      eventId: event.id,
      eventType: eventType,
      summary: event.summary,
      resource: resource
    },
    timestamp: new Date()
  });
  
  // Handle different event types
  switch (eventType) {
    case 'PAYMENT.SALE.COMPLETED':
      // Process successful payment
      await handlePaymentCompleted(resource);
      break;
      
    case 'PAYMENT.SUBSCRIPTION.CREATED':
    case 'BILLING.SUBSCRIPTION.CREATED':
      // Process subscription creation
      await handleSubscriptionCreated(resource);
      break;
      
    case 'PAYMENT.SUBSCRIPTION.CANCELLED':
    case 'BILLING.SUBSCRIPTION.CANCELLED':
      // Process subscription cancellation
      await handleSubscriptionCancelled(resource);
      break;
      
    case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':
      // Process failed subscription payment
      await handleSubscriptionPaymentFailed(resource);
      break;
      
    // Add more event handlers as needed
    
    default:
      // Log unhandled event types
      console.log(`Unhandled PayPal event type: ${eventType}`);
  }
}

// Handler functions for different PayPal events
async function handlePaymentCompleted(resource: any) {
  // Implement payment completion logic
  // This could include:
  // - Updating user subscription status
  // - Sending confirmation emails
  // - Updating order status
  console.log('Payment completed:', resource.id);
}

async function handleSubscriptionCreated(resource: any) {
  // Implement subscription creation logic
  console.log('Subscription created:', resource.id);
}

async function handleSubscriptionCancelled(resource: any) {
  // Implement subscription cancellation logic
  console.log('Subscription cancelled:', resource.id);
}

async function handleSubscriptionPaymentFailed(resource: any) {
  // Implement failed payment handling logic
  console.log('Subscription payment failed:', resource.id);
}

// Main webhook handler
export async function POST(req: NextRequest) {
  try {
    // Parse the request body
    const body = await req.text();
    const event = JSON.parse(body);
    
    // Get PayPal settings
    await dbConnect();
    const paymentSettings = await PaymentSetting.getPaymentSettings();
    
    if (!paymentSettings || !paymentSettings.paypal) {
      return NextResponse.json({ error: 'PayPal settings not configured' }, { status: 500 });
    }
    
    const { webhookId, sandbox = true } = paymentSettings.paypal;
    
    if (!webhookId) {
      return NextResponse.json({ error: 'PayPal webhook ID not configured' }, { status: 500 });
    }
    
    // Verify the webhook signature
    const isVerified = await verifyPayPalWebhookSignature(
      body,
      req.headers,
      webhookId,
      sandbox
    );
    
    if (!isVerified) {
      console.error('PayPal webhook signature verification failed');
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }
    
    // Process the event
    await processPayPalEvent(event);
    
    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Error processing PayPal webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Return 405 for other methods
export async function GET() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function PUT() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function DELETE() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
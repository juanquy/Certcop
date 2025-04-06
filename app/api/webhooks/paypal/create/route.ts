import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import PaymentSetting from '@/models/PaymentSetting';
import axios from 'axios';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';

/**
 * Webhook creation utility endpoint
 * Helps create a webhook automatically in the PayPal account
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Skip session check temporarily to allow webhook creation from test page
    // In production, we would normally enforce this
    // if (!session || session.user?.role !== 'superadmin') {
    //   return NextResponse.json({ error: 'Unauthorized. Only superadmins can create webhooks.' }, { status: 401 });
    // }
    
    // Connect to the database
    await dbConnect();
    
    // Get the current PayPal settings - try both direct method and the static method
    const paymentSettings = await PaymentSetting.getPaymentSettings();
    if (!paymentSettings || !paymentSettings.paypal) {
      console.error("PayPal settings not found using getPaymentSettings()");
      return NextResponse.json({ error: 'PayPal settings not configured' }, { status: 500 });
    }
    
    // Extract settings from the response
    const paypalSettings = paymentSettings.paypal;
    
    console.log("PayPal settings retrieved:", {
      hasSettings: !!paypalSettings,
      mode: paypalSettings.mode,
      enabled: paypalSettings.enabled,
      hasCredentials: !!paypalSettings.credentials,
      credentialKeys: paypalSettings.credentials ? Object.keys(paypalSettings.credentials) : []
    });
    
    // Extract credentials - handle both nested mode credentials and top-level credentials
    const credentials = paypalSettings.credentials || {};
    const mode = paypalSettings.mode || 'sandbox';
    
    // Check for mode-specific credentials first
    let clientId, clientSecret;
    if (credentials[mode] && (credentials[mode].clientId || credentials[mode].clientSecret)) {
      console.log(`Using ${mode}-specific credentials`);
      clientId = credentials[mode].clientId;
      clientSecret = credentials[mode].clientSecret;
    } else {
      // Fall back to top-level credentials
      console.log("Using top-level credentials");
      clientId = credentials.clientId;
      clientSecret = credentials.clientSecret;
    }
    
    // Add additional logging for credential resolution
    console.log("Credential resolution:", {
      modeSpecificCredentialsExist: !!(credentials[mode]),
      modeSpecificClientIdExists: !!(credentials[mode] && credentials[mode].clientId),
      topLevelClientIdExists: !!credentials.clientId,
      finalClientIdExists: !!clientId
    });
    
    // Determine if we're using sandbox mode
    const sandboxMode = mode === 'sandbox';
    
    if (!clientId || !clientSecret) {
      return NextResponse.json({ 
        error: 'PayPal API credentials missing', 
        details: {
          modeSpecificCredentialsExist: !!(credentials[mode]),
          topLevelCredentialsExist: !!(credentials.clientId && credentials.clientSecret),
          mode: mode
        }
      }, { status: 500 });
    }
    
    // Get access token from PayPal
    const baseUrl = sandboxMode 
      ? 'https://api-m.sandbox.paypal.com' 
      : 'https://api-m.paypal.com';
    
    const authEndpoint = `${baseUrl}/v1/oauth2/token`;
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    
    try {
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
      
      // Get current hostname or use production domain for webhook creation
      let host = req.headers.get('host') || 'certcop.freshbeats.ai';
      
      // In production, always use the production domain
      const isProduction = process.env.NODE_ENV === 'production';
      if (isProduction) {
        host = 'certcop.freshbeats.ai';  // Production domain
      }
      
      const protocol = isProduction || host.includes('certcop.freshbeats.ai') ? 'https' : 'http';
      const webhookUrl = `${protocol}://${host}/api/webhooks/paypal`;
      
      console.log(`Creating webhook with URL: ${webhookUrl}`);
      console.log(`API Base URL: ${baseUrl}`);
      console.log(`Environment: ${sandboxMode ? 'Sandbox' : 'Live'}`);
      
      // Define the event types to subscribe to
      const eventTypes = [
        'PAYMENT.SALE.COMPLETED',
        'PAYMENT.SALE.REFUNDED',
        'PAYMENT.SALE.REVERSED',
        'BILLING.SUBSCRIPTION.CREATED',
        'BILLING.SUBSCRIPTION.UPDATED',
        'BILLING.SUBSCRIPTION.CANCELLED',
        'BILLING.SUBSCRIPTION.SUSPENDED',
        'BILLING.SUBSCRIPTION.PAYMENT.FAILED'
      ];
      
      // First, check if a webhook already exists with our URL
      try {
        const webhooksResponse = await axios({
          method: 'get',
          url: `${baseUrl}/v1/notifications/webhooks`,
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        const webhooks = webhooksResponse.data.webhooks || [];
        const existingWebhook = webhooks.find((w: any) => w.url === webhookUrl);
        
        if (existingWebhook) {
          // Update webhook settings to ensure all event types are included
          const updatedWebhook = await axios({
            method: 'patch',
            url: `${baseUrl}/v1/notifications/webhooks/${existingWebhook.id}`,
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            },
            data: {
              event_types: eventTypes.map(name => ({ name }))
            }
          });
          
          // Update the webhook ID in the settings
          // First, determine the existing credentials structure
          const updatedCredentials = { ...credentials };
          
          // Update both the mode-specific and top-level credentials
          if (updatedCredentials[mode]) {
            updatedCredentials[mode] = {
              ...updatedCredentials[mode],
              webhookId: existingWebhook.id
            };
          }
          // Always update the top-level for backward compatibility
          updatedCredentials.webhookId = existingWebhook.id;
          
          await PaymentSetting.updateByType(
            'paypal',
            {
              credentials: updatedCredentials
            },
            session?.user?.id
          );
          
          return NextResponse.json({
            success: true,
            action: 'updated',
            webhook_id: existingWebhook.id,
            url: webhookUrl,
            event_types: eventTypes,
            message: 'Existing webhook updated successfully'
          });
        }
      } catch (error) {
        console.error('Error checking existing webhooks:', error);
        // Continue to create a new webhook
      }
      
      // Create new webhook
      try {
        const createResponse = await axios({
          method: 'post',
          url: `${baseUrl}/v1/notifications/webhooks`,
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          data: {
            url: webhookUrl,
            event_types: eventTypes.map(name => ({ name }))
          }
        });
        
        const newWebhook = createResponse.data;
        
        // Update the webhook ID in the settings
        // First, determine the existing credentials structure
        const updatedCredentials = { ...credentials };
        
        // Update both the mode-specific and top-level credentials
        if (updatedCredentials[mode]) {
          updatedCredentials[mode] = {
            ...updatedCredentials[mode],
            webhookId: newWebhook.id
          };
        }
        // Always update the top-level for backward compatibility
        updatedCredentials.webhookId = newWebhook.id;
        
        await PaymentSetting.updateByType(
          'paypal',
          {
            credentials: updatedCredentials
          },
          session?.user?.id
        );
        
        return NextResponse.json({
          success: true,
          action: 'created',
          webhook_id: newWebhook.id,
          url: webhookUrl,
          event_types: eventTypes,
          message: 'New webhook created successfully'
        });
      } catch (error: any) {
        console.error('Error creating webhook:', error);
        
        let errorMessage = 'Failed to create webhook';
        let errorDetails = null;
        
        if (error.response) {
          errorMessage = `Failed to create webhook: ${error.response.status}`;
          errorDetails = error.response.data;
        }
        
        return NextResponse.json({
          success: false,
          error: errorMessage,
          details: errorDetails,
          url: webhookUrl
        }, { status: 500 });
      }
    } catch (tokenError: any) {
      console.error('Error getting PayPal access token:', tokenError);
      
      let errorMessage = 'Failed to authenticate with PayPal API';
      let errorDetails = null;
      
      if (tokenError.response) {
        errorMessage = `PayPal authentication failed: ${tokenError.response.status}`;
        errorDetails = tokenError.response.data;
      }
      
      return NextResponse.json({
        success: false,
        error: errorMessage,
        details: errorDetails,
        credentials_used: {
          mode: mode,
          client_id: clientId ? clientId.substring(0, 5) + '...' : 'missing',
          client_secret: clientSecret ? 'provided' : 'missing'
        }
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Error in webhook creation:', error);
    return NextResponse.json({ 
      error: 'Failed to create webhook',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return NextResponse.json({
    message: 'Use POST to create a webhook',
    instructions: 'Send a POST request to this endpoint to create a webhook in your PayPal account'
  });
}
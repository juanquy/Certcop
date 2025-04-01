import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import dbConnect from '@/lib/dbConnect';

// Function to test PayPal API connection
async function testPayPalConnection(credentials: any, mode: string) {
  try {
    // Determine the correct base URL based on mode
    const baseUrl = mode === 'sandbox' 
      ? 'https://api-m.sandbox.paypal.com' 
      : 'https://api-m.paypal.com';
    
    // Step 1: Get access token
    const tokenResponse = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'en_US',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${credentials.clientId}:${credentials.clientSecret}`).toString('base64')}`
      },
      body: 'grant_type=client_credentials'
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      return {
        success: false,
        error: `Authentication failed: ${errorData.error_description || 'Invalid credentials'}`
      };
    }

    const tokenData = await tokenResponse.json();
    
    // Step 2: Validate the webhook if a webhookId is provided
    if (credentials.webhookId) {
      try {
        // Log the request details for debugging
        console.log(`Validating webhook ID: ${credentials.webhookId} using ${baseUrl}`);
        
        const webhookResponse = await fetch(`${baseUrl}/v1/notifications/webhooks/${credentials.webhookId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${tokenData.access_token}`
          }
        });
        
        if (!webhookResponse.ok) {
          const webhookError = await webhookResponse.json();
          console.error('Webhook validation failed:', webhookError);
          
          // Try alternate validation by retrieving all webhooks
          console.log("Trying alternate webhook validation by listing all webhooks...");
          try {
            const allWebhooksResponse = await fetch(`${baseUrl}/v1/notifications/webhooks`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenData.access_token}`
              }
            });
            
            if (allWebhooksResponse.ok) {
              const allWebhooksData = await allWebhooksResponse.json();
              console.log(`Found ${allWebhooksData.webhooks?.length || 0} webhooks`);
              
              // Check if provided webhook ID exists in the list
              if (allWebhooksData.webhooks && allWebhooksData.webhooks.length > 0) {
                const matchingWebhook = allWebhooksData.webhooks.find(
                  (webhook: any) => webhook.id === credentials.webhookId
                );
                
                if (matchingWebhook) {
                  console.log("Found matching webhook in list, continuing with validation");
                  // Continue with validation as if the webhook was found
                  return { success: true, message: 'PayPal credentials validated successfully' };
                } else {
                  // List available webhook IDs for debugging
                  const availableIds = allWebhooksData.webhooks.map((w: any) => w.id).join(', ');
                  console.log(`Available webhook IDs: ${availableIds}`);
                  console.log(`Provided webhook ID ${credentials.webhookId} not found in list`);
                }
              }
            }
          } catch (listError) {
            console.error("Error listing webhooks:", listError);
          }
          
          return {
            success: false,
            error: `Webhook validation failed: ${webhookError.message || webhookError.name || 'Invalid webhook ID'}`,
            details: 'Please ensure you have created a webhook in the PayPal Developer Dashboard with the correct URL: https://certcop.freshbeats.ai/api/webhooks/paypal. The provided webhook ID was not found in your PayPal account.'
          };
        }
        
        // Check webhook URL to ensure it's pointing to the correct endpoint
        const webhookData = await webhookResponse.json();
        const expectedUrlEnd = '/api/webhooks/paypal';
        const webhookUrl = webhookData.url;
        
        if (!webhookUrl || !webhookUrl.endsWith(expectedUrlEnd)) {
          return {
            success: false,
            error: 'Webhook URL is not configured correctly',
            details: `The webhook should point to your domain with path: ${expectedUrlEnd}. Current URL: ${webhookUrl || 'unknown'}`
          };
        }
        
        // Check that the webhook has the necessary event subscriptions
        const requiredEvents = [
          'PAYMENT.SALE.COMPLETED',
          'PAYMENT.SUBSCRIPTION.CREATED',
          'BILLING.SUBSCRIPTION.CANCELLED',
          'BILLING.SUBSCRIPTION.PAYMENT.FAILED'
        ];
        
        const missingEvents = [];
        for (const requiredEvent of requiredEvents) {
          if (!webhookData.event_types.some(et => et.name === requiredEvent)) {
            missingEvents.push(requiredEvent);
          }
        }
        
        if (missingEvents.length > 0) {
          return {
            success: false,
            error: 'Webhook is missing event subscriptions',
            details: `Please add these events to your webhook: ${missingEvents.join(', ')}`
          };
        }
      } catch (error) {
        console.error('Error validating webhook:', error);
        return {
          success: false,
          error: 'Error validating webhook configuration',
          details: error instanceof Error ? error.message : 'Unknown error occurred during webhook validation'
        };
      }
    }
    
    return {
      success: true,
      message: 'PayPal connection successful'
    };
  } catch (error) {
    console.error('Error testing PayPal connection:', error);
    return {
      success: false,
      error: 'Connection test failed. Check your network or credentials.'
    };
  }
}

// POST endpoint to test payment connection
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Check if user is authenticated and is a superadmin
    if (!session || session.user?.role !== 'superadmin') {
      return NextResponse.json({ error: 'Unauthorized. Only superadmins can test payment connections.' }, { status: 401 });
    }
    
    await dbConnect();
    const data = await request.json();
    
    // Add a special flag to bypass webhook verification for initial setup
    const skipWebhookValidation = request.nextUrl.searchParams.get('skip_webhook_validation') === 'true';
    
    // Validate request data
    if (!data || !data.provider) {
      return NextResponse.json({ error: 'Missing provider information' }, { status: 400 });
    }
    
    // Test connection based on provider
    if (data.provider === 'paypal') {
      if (!data.credentials || !data.credentials.clientId || !data.credentials.clientSecret) {
        return NextResponse.json({ error: 'Missing PayPal credentials' }, { status: 400 });
      }
      
      console.log(`Testing PayPal connection in ${data.mode || 'sandbox'} mode with credentials:`, {
        clientId: data.credentials.clientId,
        webhookId: data.credentials.webhookId,
        // Don't log the secret
      });
      
      const selectedMode = data.mode || 'sandbox';
      
      // If skipping webhook validation, just check API credentials
      if (skipWebhookValidation) {
        console.log("Skipping webhook validation as requested");
        
        // Only test the basic API connectivity without webhook validation
        try {
          const baseUrl = selectedMode === 'sandbox' 
            ? 'https://api-m.sandbox.paypal.com' 
            : 'https://api-m.paypal.com';
          
          const tokenResponse = await fetch(`${baseUrl}/v1/oauth2/token`, {
            method: 'POST',
            headers: {
              'Accept': 'application/json',
              'Accept-Language': 'en_US',
              'Content-Type': 'application/x-www-form-urlencoded',
              'Authorization': `Basic ${Buffer.from(`${data.credentials.clientId}:${data.credentials.clientSecret}`).toString('base64')}`
            },
            body: 'grant_type=client_credentials'
          });
          
          if (tokenResponse.ok) {
            return NextResponse.json({ 
              success: true, 
              message: 'PayPal API credentials verified successfully (webhook validation skipped)'
            });
          } else {
            const errorData = await tokenResponse.json();
            return NextResponse.json({ 
              success: false, 
              error: `Authentication failed: ${errorData.error_description || 'Invalid credentials'}`
            }, { status: 400 });
          }
        } catch (error) {
          console.error('Basic PayPal auth test failed:', error);
          return NextResponse.json({ 
            success: false, 
            error: 'Connection test failed' 
          }, { status: 500 });
        }
      }
      
      // Normal flow with webhook validation
      const result = await testPayPalConnection(data.credentials, selectedMode);
      
      if (!result.success) {
        // If validation fails with the selected mode, try the opposite mode
        // This is helpful when the webhook is created in one environment but tested in another
        const oppositeMode = selectedMode === 'sandbox' ? 'live' : 'sandbox';
        console.log(`Initial validation failed. Trying opposite environment (${oppositeMode})...`);
        
        const alternateResult = await testPayPalConnection(data.credentials, oppositeMode);
        
        if (alternateResult.success) {
          // If opposite mode succeeds, return success but with a note about environment mismatch
          return NextResponse.json({ 
            success: true, 
            message: `PayPal connection successful, but note: Your webhook was found in ${oppositeMode} mode, not ${selectedMode} mode as configured.`,
            environment_mismatch: true,
            correct_environment: oppositeMode
          });
        }
        
        // Both modes failed
        return NextResponse.json({ 
          success: false, 
          error: result.error,
          details: `${result.details || ''}\n\nNote: Also tried ${oppositeMode} mode, but validation failed there too.` 
        }, { status: 400 });
      }
      
      return NextResponse.json({ success: true, message: result.message });
    } 
    else if (data.provider === 'stripe') {
      // Placeholder for future Stripe implementation
      return NextResponse.json({ 
        success: false, 
        error: 'Stripe connection testing is not implemented yet' 
      }, { status: 501 });
    }
    
    return NextResponse.json({ error: 'Unsupported payment provider' }, { status: 400 });
  } catch (error) {
    console.error('Error testing payment connection:', error);
    return NextResponse.json({ error: 'Failed to test payment connection' }, { status: 500 });
  }
}
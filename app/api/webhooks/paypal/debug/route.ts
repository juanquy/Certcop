import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import PaymentSetting from '@/models/PaymentSetting';
import axios from 'axios';

/**
 * Debug endpoint for PayPal webhook configuration
 * This route helps diagnose webhook issues by listing configured webhooks
 * and validating the current webhook ID configuration.
 */
export async function GET(req: NextRequest) {
  try {
    // Get PayPal settings
    await dbConnect();
    const paymentSettings = await PaymentSetting.getPaymentSettings();
    
    if (!paymentSettings || !paymentSettings.paypal) {
      return NextResponse.json({ error: 'PayPal settings not configured' }, { status: 500 });
    }
    
    const { clientId, clientSecret, webhookId, sandbox = true } = paymentSettings.paypal;
    
    if (!clientId || !clientSecret) {
      return NextResponse.json({ error: 'PayPal credentials missing' }, { status: 500 });
    }
    
    // Get access token from PayPal
    const baseUrl = sandbox 
      ? 'https://api-m.sandbox.paypal.com' 
      : 'https://api-m.paypal.com';
    
    const authEndpoint = `${baseUrl}/v1/oauth2/token`;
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
    
    // Get all webhooks
    console.log(`Fetching webhooks from ${baseUrl}/v1/notifications/webhooks`);
    console.log(`Using access token: ${accessToken.substring(0, 10)}...`);
    
    const webhooksResponse = await axios({
      method: 'get',
      url: `${baseUrl}/v1/notifications/webhooks`,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Webhooks response:', JSON.stringify(webhooksResponse.data, null, 2));
    
    const webhooks = webhooksResponse.data.webhooks || [];
    
    // Check if configured webhook ID exists
    const webhookInfo = webhooks.find((webhook: any) => webhook.id === webhookId);
    
    // Try direct webhook retrieval if we have an ID
    let directWebhookInfo = null;
    if (webhookId) {
      try {
        // Log webhook ID details to help spot format issues
        console.log(`Webhook ID details:
- Length: ${webhookId.length}
- Format: ${webhookId.match(/^[A-Z0-9]+$/) ? 'Valid (alphanumeric)' : 'Invalid (contains non-alphanumeric characters)'}
- Characters: ${[...webhookId].join(' ')}
- Hex representation: ${Buffer.from(webhookId).toString('hex')}
- Possible quotes/whitespace: ${webhookId !== webhookId.trim() ? 'Yes' : 'No'}
        `);
        
        console.log(`Trying direct webhook lookup for ID: ${webhookId}`);
        
        // Try with trimmed webhook ID in case of whitespace issues
        const trimmedWebhookId = webhookId.trim();
        if (trimmedWebhookId !== webhookId) {
          console.log(`Webhook ID contains whitespace. Using trimmed version: "${trimmedWebhookId}"`);
        }
        
        const directResponse = await axios({
          method: 'get',
          url: `${baseUrl}/v1/notifications/webhooks/${trimmedWebhookId}`,
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }).catch(error => {
          console.log(`Direct webhook lookup failed: ${error.message}`);
          if (error.response) {
            console.log(`Status: ${error.response.status}`);
            console.log(`Data:`, JSON.stringify(error.response.data, null, 2));
          }
          return { data: null };
        });
        
        if (directResponse.data) {
          console.log(`Direct webhook lookup successful:`, directResponse.data);
          directWebhookInfo = directResponse.data;
        }
        
        // Try webhook verification as an alternative approach
        console.log("Attempting webhook verification as an alternative test...");
        try {
          // Create a dummy webhook event for testing
          const dummyEvent = {
            id: "WH-00000000000-0000000000",
            event_type: "TEST_EVENT",
            resource_type: "test",
            resource: { id: "test" },
            create_time: new Date().toISOString(),
            summary: "Test event"
          };
          
          // Create mock headers similar to what PayPal would send
          const mockHeaders = {
            "paypal-auth-algo": "SHA256withRSA",
            "paypal-cert-url": "https://api.paypal.com/v1/notifications/certs/CERT-00000000000000000",
            "paypal-transmission-id": "00000000-0000-0000-0000-000000000000",
            "paypal-transmission-sig": "test_signature",
            "paypal-transmission-time": new Date().toISOString()
          };
          
          // Try verification API
          const verifyResponse = await axios({
            method: 'post',
            url: `${baseUrl}/v1/notifications/verify-webhook-signature`,
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${accessToken}`
            },
            data: {
              auth_algo: mockHeaders["paypal-auth-algo"],
              cert_url: mockHeaders["paypal-cert-url"],
              transmission_id: mockHeaders["paypal-transmission-id"],
              transmission_sig: mockHeaders["paypal-transmission-sig"],
              transmission_time: mockHeaders["paypal-transmission-time"],
              webhook_id: trimmedWebhookId,
              webhook_event: dummyEvent
            }
          }).catch(error => {
            // This will likely fail with INVALID signature, but we're looking for webhook_id validation errors
            console.log("Verification API response (expected to fail with signature issues):");
            if (error.response) {
              console.log(`Status: ${error.response.status}`);
              console.log(`Data:`, JSON.stringify(error.response.data, null, 2));
              
              // If the error is not about webhook ID but about signature, the webhook ID is probably valid
              const errorData = error.response.data;
              if (errorData && 
                  errorData.name !== "INVALID_RESOURCE_ID" && 
                  !errorData.message?.includes("webhook")) {
                console.log("Webhook ID appears valid (verification fails due to expected signature issues, not webhook ID issues)");
                // We can consider the webhook ID valid in this case
                if (!directWebhookInfo) {
                  directWebhookInfo = { id: trimmedWebhookId, valid: true, note: "Inferred from verification API" };
                }
              }
            }
            return { data: null };
          });
          
          // If we somehow got a success (unlikely), log it
          if (verifyResponse.data) {
            console.log("Verification API succeeded (unexpected):", verifyResponse.data);
          }
        } catch (verifyError) {
          console.error("Error in verification test:", verifyError);
        }
      } catch (error) {
        console.error(`Error in direct webhook lookup: ${error}`);
      }
    }
    
    // Try sandbox mode if we're in live and vice versa
    let oppositeEnvWebhooks = [];
    try {
      const oppositeBaseUrl = sandbox 
        ? 'https://api-m.paypal.com' 
        : 'https://api-m.sandbox.paypal.com';
      
      console.log(`Trying opposite environment (${sandbox ? 'production' : 'sandbox'}) at ${oppositeBaseUrl}`);
      
      // Get new token for opposite environment
      const oppositeTokenResponse = await axios({
        method: 'post',
        url: `${oppositeBaseUrl}/v1/oauth2/token`,
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        data: 'grant_type=client_credentials'
      }).catch(e => {
        console.log(`Failed to get token for opposite environment: ${e.message}`);
        return { data: { access_token: null } };
      });
      
      if (oppositeTokenResponse.data.access_token) {
        const oppositeWebhooksResponse = await axios({
          method: 'get',
          url: `${oppositeBaseUrl}/v1/notifications/webhooks`,
          headers: {
            'Authorization': `Bearer ${oppositeTokenResponse.data.access_token}`,
            'Content-Type': 'application/json'
          }
        }).catch(e => {
          console.log(`Failed to get webhooks in opposite environment: ${e.message}`);
          return { data: { webhooks: [] } };
        });
        
        oppositeEnvWebhooks = oppositeWebhooksResponse.data.webhooks || [];
        console.log(`Found ${oppositeEnvWebhooks.length} webhooks in opposite environment`);
      }
    } catch (error) {
      console.error(`Error checking opposite environment: ${error}`);
    }
    
    // Format webhook data for response
    const formattedWebhooks = webhooks.map((webhook: any) => ({
      id: webhook.id,
      url: webhook.url,
      event_types: webhook.event_types.map((et: any) => et.name)
    }));
    
    // Format opposite environment webhooks
    const formattedOppositeWebhooks = oppositeEnvWebhooks.map((webhook: any) => ({
      id: webhook.id,
      url: webhook.url,
      event_types: webhook.event_types.map((et: any) => et.name)
    }));
    
    // Check if the webhook ID exists in the opposite environment
    const oppositeWebhookInfo = oppositeEnvWebhooks.find((webhook: any) => webhook.id === webhookId);
    
    return NextResponse.json({
      environment: sandbox ? 'sandbox' : 'production',
      configured_webhook_id: webhookId || 'Not configured',
      webhook_found: Boolean(webhookInfo),
      webhook_count: webhooks.length,
      webhooks: formattedWebhooks,
      webhook_url: webhookInfo ? webhookInfo.url : null,
      direct_webhook_lookup: {
        success: Boolean(directWebhookInfo),
        details: directWebhookInfo
      },
      opposite_environment: {
        name: sandbox ? 'production' : 'sandbox',
        webhook_count: oppositeEnvWebhooks.length,
        webhook_found: Boolean(oppositeWebhookInfo),
        webhook_url: oppositeWebhookInfo ? oppositeWebhookInfo.url : null,
        webhooks: formattedOppositeWebhooks
      },
      recommendation: oppositeWebhookInfo && !webhookInfo 
        ? `Your webhook ID (${webhookId}) was found in the ${sandbox ? 'production' : 'sandbox'} environment, but you are currently configured to use the ${sandbox ? 'sandbox' : 'production'} environment. Please change your environment setting to match where your webhook is created.`
        : null,
      endpoints: {
        paypal_api: baseUrl,
        webhook_endpoint: `${req.nextUrl.origin}/api/webhooks/paypal`
      }
    });
  } catch (error) {
    console.error('Error debugging PayPal webhooks:', error);
    return NextResponse.json({ 
      error: 'Failed to debug PayPal webhooks',
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.stack : null) : null
    }, { status: 500 });
  }
}
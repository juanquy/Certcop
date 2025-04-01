import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import PaymentSetting from '@/models/PaymentSetting';
import dbConnect from '@/lib/dbConnect';

// GET payment settings
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    // Check if user is authenticated and is an admin or superadmin
    if (!session || !(session.user?.role === 'admin' || session.user?.role === 'superadmin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    await dbConnect();
    
    // Get payment settings
    const paypalSettings = await PaymentSetting.getByType('paypal');
    const stripeSettings = await PaymentSetting.getByType('stripe');
    
    // Create default settings if they don't exist
    const response = {
      paypal: paypalSettings || {
        type: 'paypal',
        name: 'PayPal',
        enabled: false,
        mode: 'sandbox',
        credentials: {
          clientId: '',
          clientSecret: '',
          webhookId: '',
        },
        config: {
          autoCapture: true,
          supportSubscriptions: true,
          supportRefunds: true,
          buttonColor: 'blue',
          buttonShape: 'rect',
          buttonLabel: 'paypal',
        },
      },
      stripe: stripeSettings || {
        type: 'stripe',
        name: 'Stripe',
        enabled: false,
        mode: 'test',
        credentials: {
          publishableKey: '',
          secretKey: '',
          webhookSecret: '',
        },
        config: {
          autoCapture: true,
          supportSubscriptions: true,
        },
      },
    };
    
    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching payment settings:', error);
    return NextResponse.json({ error: 'Failed to fetch payment settings' }, { status: 500 });
  }
}

// POST (update) payment settings
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    // Check if user is authenticated and is a superadmin
    if (!session || session.user?.role !== 'superadmin') {
      console.log('Unauthorized attempt to update payment settings. User role:', session?.user?.role);
      return NextResponse.json({ error: 'Unauthorized. Only superadmins can update payment settings.' }, { status: 401 });
    }
    
    console.log('Processing payment settings update by user:', session.user.id);
    
    // Set a flag to skip webhook validation if needed (for initial setup)
    const skipWebhookValidation = request.nextUrl.searchParams.get('skip_webhook_validation') === 'true';
    if (skipWebhookValidation) {
      console.log('Webhook validation will be skipped for this update');
    }
    
    let data;
    try {
      data = await request.json();
      console.log('Received payment settings update request:', {
        paypal: data.paypal ? {
          enabled: data.paypal.enabled,
          mode: data.paypal.mode,
          credentials: {
            clientId: data.paypal.credentials?.clientId ? '(set)' : '(empty)',
            clientSecret: data.paypal.credentials?.clientSecret ? '(set)' : '(empty)',
            webhookId: data.paypal.credentials?.webhookId ? '(set)' : '(empty)'
          }
        } : null,
        stripe: data.stripe ? {
          enabled: data.stripe.enabled,
          mode: data.stripe.mode
        } : null
      });
    } catch (parseError) {
      console.error('Error parsing request JSON:', parseError);
      return NextResponse.json({ 
        error: 'Invalid JSON in request body',
        details: parseError instanceof Error ? parseError.message : 'Unknown parsing error'  
      }, { status: 400 });
    }
    
    try {
      await dbConnect();
      console.log('Database connection established');
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      return NextResponse.json({ 
        error: 'Database connection failed',
        details: dbError instanceof Error ? dbError.message : 'Unknown database error'  
      }, { status: 500 });
    }
    
    // Validate request data
    if (!data || (!data.paypal && !data.stripe)) {
      console.error('Invalid payment settings data:', data);
      return NextResponse.json({ error: 'Invalid request data' }, { status: 400 });
    }
    
    // Update paypal settings if provided
    if (data.paypal) {
      try {
        console.log('Updating PayPal settings');
        
        // Clean webhook ID (remove any whitespace)
        let webhookId = data.paypal.credentials.webhookId || '';
        if (webhookId) {
          const cleanWebhookId = webhookId.trim();
          if (cleanWebhookId !== webhookId) {
            console.log(`Cleaned webhook ID from "${webhookId}" to "${cleanWebhookId}"`);
            webhookId = cleanWebhookId;
          }
        }
        
        const paypalResult = await PaymentSetting.updateByType(
          'paypal',
          {
            name: 'PayPal',
            enabled: data.paypal.enabled,
            mode: data.paypal.mode,
            credentials: {
              clientId: data.paypal.credentials.clientId,
              clientSecret: data.paypal.credentials.clientSecret,
              webhookId: webhookId,
            },
            config: {
              autoCapture: data.paypal.config.autoCapture,
              supportSubscriptions: data.paypal.config.supportSubscriptions,
              supportRefunds: data.paypal.config.supportRefunds,
              buttonColor: data.paypal.config.buttonColor,
              buttonShape: data.paypal.config.buttonShape,
              buttonLabel: data.paypal.config.buttonLabel,
            },
          },
          session.user.id
        );
        
        console.log('PayPal settings updated successfully:', paypalResult ? paypalResult._id : 'No result');
      } catch (paypalError) {
        console.error('Error updating PayPal settings:', paypalError);
        return NextResponse.json({ 
          error: 'Failed to update PayPal settings', 
          details: paypalError instanceof Error ? paypalError.message : 'Unknown PayPal error'
        }, { status: 500 });
      }
    }
    
    // Update stripe settings if provided
    if (data.stripe) {
      try {
        console.log('Updating Stripe settings');
        const stripeResult = await PaymentSetting.updateByType(
          'stripe',
          {
            name: 'Stripe',
            enabled: data.stripe.enabled,
            mode: data.stripe.mode,
            credentials: {
              publishableKey: data.stripe.credentials.publishableKey,
              secretKey: data.stripe.credentials.secretKey,
              webhookSecret: data.stripe.credentials.webhookSecret,
            },
            config: {
              autoCapture: data.stripe.config.autoCapture,
              supportSubscriptions: data.stripe.config.supportSubscriptions,
            },
          },
          session.user.id
        );
        
        console.log('Stripe settings updated successfully:', stripeResult ? stripeResult._id : 'No result');
      } catch (stripeError) {
        console.error('Error updating Stripe settings:', stripeError);
        return NextResponse.json({ 
          error: 'Failed to update Stripe settings',
          details: stripeError instanceof Error ? stripeError.message : 'Unknown Stripe error'
        }, { status: 500 });
      }
    }
    
    console.log('All payment settings updated successfully');
    return NextResponse.json({ success: true, message: 'Payment settings updated successfully' });
  } catch (error) {
    console.error('Error updating payment settings:', error);
    return NextResponse.json({ 
      error: 'Failed to update payment settings',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.stack : null) : null
    }, { status: 500 });
  }
}
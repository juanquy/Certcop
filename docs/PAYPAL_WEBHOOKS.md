# PayPal Webhook Integration in CertCop

This document provides information about how CertCop uses PayPal webhooks to handle payment notifications.

## Overview

CertCop integrates with PayPal to process payments for subscription plans and other services. The PayPal webhook integration allows the application to receive real-time notifications about payment events, such as successful payments, subscription creations, and subscription cancellations.

## How It Works

1. When a payment-related event occurs in your PayPal account, PayPal sends an HTTP POST notification to the webhook URL configured in your PayPal Developer Dashboard.
2. CertCop receives this notification at the `/api/webhooks/paypal` endpoint.
3. CertCop verifies the authenticity of the notification using PayPal's webhook signature verification.
4. Once verified, CertCop processes the event and updates the relevant data in the application.

## Webhook Events

CertCop listens for the following PayPal event types:

| Event Type | Description | Action Taken |
|------------|-------------|--------------|
| `PAYMENT.SALE.COMPLETED` | A payment has been received | Updates user subscription status, records payment |
| `PAYMENT.SUBSCRIPTION.CREATED` | A new subscription has been created | Activates user subscription |
| `BILLING.SUBSCRIPTION.CREATED` | A new subscription has been created (alternative event) | Activates user subscription |
| `PAYMENT.SUBSCRIPTION.CANCELLED` | A subscription has been cancelled | Updates user subscription status |
| `BILLING.SUBSCRIPTION.CANCELLED` | A subscription has been cancelled (alternative event) | Updates user subscription status |
| `BILLING.SUBSCRIPTION.PAYMENT.FAILED` | A subscription payment has failed | Records failed payment, notifies admin |

## Setting Up PayPal Webhooks

To set up PayPal webhooks for your CertCop application:

1. Log in to the [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/)
2. Navigate to the Apps & Credentials section
3. Select your application
4. Scroll down to the Webhooks section
5. Click "Add Webhook"
6. Enter your webhook URL: `https://your-certcop-domain.com/api/webhooks/paypal`
7. Select the event types listed above
8. Save the webhook configuration
9. Copy the Webhook ID from the webhook details page
10. In CertCop, go to Settings > Payment Integration
11. Paste the Webhook ID in the "Webhook ID" field
12. Save the settings

## Security Considerations

CertCop implements several security measures for webhook handling:

1. **Signature Verification**: Each webhook notification is verified using PayPal's signature verification process to ensure it was sent by PayPal.
2. **HTTPS**: All webhook communications occur over HTTPS.
3. **Error Handling**: Any errors in processing webhooks are logged for investigation.
4. **Idempotency**: Webhook handlers are designed to be idempotent to prevent duplicate processing.

## Troubleshooting

If you encounter issues with PayPal webhooks:

1. Check that the webhook URL is correctly configured in the PayPal Developer Dashboard
2. Verify that the Webhook ID is correctly entered in CertCop settings
3. Ensure the application has the correct PayPal credentials (Client ID and Secret)
4. Review the server logs for any error messages related to webhook processing
5. Use the "Test Connection" feature in the Payment Settings page to validate your configuration

## Testing Webhooks

You can test webhook functionality using PayPal's sandbox environment:

1. Configure your PayPal integration to use the Sandbox mode
2. Create test accounts in the PayPal Developer Dashboard
3. Perform test transactions with these accounts
4. PayPal will send webhook notifications to your specified URL
5. Verify that CertCop processes these notifications correctly

## Related Documentation

- [PayPal Developer Documentation for Webhooks](https://developer.paypal.com/api/rest/webhooks/)
- [PayPal REST API Reference](https://developer.paypal.com/docs/api/overview/)
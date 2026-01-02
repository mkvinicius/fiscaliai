// Blueprint: Stripe webhook handlers
import { getStripeSync, getUncachableStripeClient } from './stripeClient';
import { storage } from './storage';

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    // Process with stripe-replit-sync
    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature);

    // Also handle custom business logic
    const stripe = await getUncachableStripeClient();
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );

    await WebhookHandlers.handleEvent(event);
  }

  static async handleEvent(event: any): Promise<void> {
    const data = event.data.object;

    switch (event.type) {
      case 'checkout.session.completed':
        await WebhookHandlers.handleCheckoutCompleted(data);
        break;
      case 'customer.subscription.updated':
      case 'customer.subscription.created':
        await WebhookHandlers.handleSubscriptionUpdated(data);
        break;
      case 'customer.subscription.deleted':
        await WebhookHandlers.handleSubscriptionDeleted(data);
        break;
      case 'invoice.payment_failed':
        await WebhookHandlers.handlePaymentFailed(data);
        break;
    }
  }

  static async handleCheckoutCompleted(session: any): Promise<void> {
    if (session.mode !== 'subscription') return;
    
    const customerId = session.customer;
    const subscriptionId = session.subscription;
    
    // Find org by customer ID and update subscription info
    const org = await storage.getOrgByStripeCustomerId(customerId);
    if (org) {
      await storage.updateOrgStripe(org.id, customerId, 'empresarial', 'active');
      console.log(`[stripe] Subscription activated for org ${org.id}`);
    }
  }

  static async handleSubscriptionUpdated(subscription: any): Promise<void> {
    const customerId = subscription.customer;
    const status = subscription.status; // active, past_due, canceled, etc.
    
    const org = await storage.getOrgByStripeCustomerId(customerId);
    if (org) {
      await storage.updateOrgStripe(org.id, customerId, 'empresarial', status);
      console.log(`[stripe] Subscription updated for org ${org.id}: ${status}`);
    }
  }

  static async handleSubscriptionDeleted(subscription: any): Promise<void> {
    const customerId = subscription.customer;
    
    const org = await storage.getOrgByStripeCustomerId(customerId);
    if (org) {
      await storage.updateOrgStripe(org.id, customerId, '', 'canceled');
      console.log(`[stripe] Subscription canceled for org ${org.id}`);
    }
  }

  static async handlePaymentFailed(invoice: any): Promise<void> {
    const customerId = invoice.customer;
    
    const org = await storage.getOrgByStripeCustomerId(customerId);
    if (org) {
      await storage.updateOrgStripe(org.id, customerId, org.subscriptionPlan || '', 'past_due');
      console.log(`[stripe] Payment failed for org ${org.id}`);
    }
  }
}

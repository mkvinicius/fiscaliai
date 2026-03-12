import { getUncachableStripeClient } from './stripeClient';
import { storage } from './storage';

const PLAN_MAP: Record<number, string> = {
  9900: "starter",
  29900: "pro",
  59900: "business",
};

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error('Payload must be a Buffer.');
    }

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
    const plan = session.metadata?.plan || 'starter';

    const user = await storage.getUserByStripeCustomerId(customerId);
    if (user) {
      await storage.updateUser(user.id, { plan, subscriptionStatus: 'active' });
      console.log(`[stripe] Subscription activated for user ${user.id}, plan: ${plan}`);
    }
  }

  static async handleSubscriptionUpdated(subscription: any): Promise<void> {
    const customerId = subscription.customer;
    const status = subscription.status;

    const user = await storage.getUserByStripeCustomerId(customerId);
    if (user) {
      await storage.updateUser(user.id, { subscriptionStatus: status });
      console.log(`[stripe] Subscription updated for user ${user.id}: ${status}`);
    }
  }

  static async handleSubscriptionDeleted(subscription: any): Promise<void> {
    const customerId = subscription.customer;

    const user = await storage.getUserByStripeCustomerId(customerId);
    if (user) {
      await storage.updateUser(user.id, { plan: 'free', subscriptionStatus: 'canceled' });
      console.log(`[stripe] Subscription canceled for user ${user.id}`);
    }
  }

  static async handlePaymentFailed(invoice: any): Promise<void> {
    const customerId = invoice.customer;

    const user = await storage.getUserByStripeCustomerId(customerId);
    if (user) {
      await storage.updateUser(user.id, { subscriptionStatus: 'past_due' });
      console.log(`[stripe] Payment failed for user ${user.id}`);
    }
  }
}

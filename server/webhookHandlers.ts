import { getStripeSync, getUncachableStripeClient } from './stripeClient';
import { storage } from './storage';

const PLAN_TO_TIER: Record<string, string> = {
  'Basic Plan': 'basic',
  'Pro Plan': 'pro',
  'Business Plan': 'business',
};

const TIER_TO_OPERATIONS: Record<string, number> = {
  'free': 20,
  'basic': 100,
  'pro': 500,
  'business': -1,
};

export class WebhookHandlers {
  static async processWebhook(payload: Buffer, signature: string, uuid: string): Promise<void> {
    if (!Buffer.isBuffer(payload)) {
      throw new Error(
        'STRIPE WEBHOOK ERROR: Payload must be a Buffer. ' +
        'Received type: ' + typeof payload + '. ' +
        'This usually means express.json() parsed the body before reaching this handler. ' +
        'FIX: Ensure webhook route is registered BEFORE app.use(express.json()).'
      );
    }

    const sync = await getStripeSync();
    await sync.processWebhook(payload, signature, uuid);

    try {
      const event = JSON.parse(payload.toString());
      await WebhookHandlers.handleCustomLogic(event);
    } catch (error) {
      console.error('Error in custom webhook handler:', error);
    }
  }

  static async handleCustomLogic(event: any): Promise<void> {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.metadata?.userId;
        const planKey = session.metadata?.plan;
        
        if (userId && planKey) {
          const operationsLimit = TIER_TO_OPERATIONS[planKey] || 20;
          
          await storage.updateUserSubscription(
            userId,
            planKey,
            session.customer,
            session.subscription
          );

          await storage.createBillingRecord({
            userId,
            event: 'subscription_created',
            plan: planKey,
            stripeEventId: event.id,
          });

          console.log(`User ${userId} upgraded to ${planKey} plan`);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        
        const user = await storage.getUserByStripeCustomerId(customerId);
        if (user) {
          const status = subscription.status;
          
          if (status === 'canceled' || status === 'unpaid' || status === 'past_due') {
            await storage.updateUserSubscription(user.id, 'free');
            console.log(`User ${user.id} subscription status changed to ${status}, downgraded to free`);
          }

          await storage.createBillingRecord({
            userId: user.id,
            event: `subscription_${status}`,
            stripeEventId: event.id,
          });
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        
        const user = await storage.getUserByStripeCustomerId(customerId);
        if (user) {
          await storage.updateUserSubscription(user.id, 'free');

          await storage.createBillingRecord({
            userId: user.id,
            event: 'subscription_deleted',
            stripeEventId: event.id,
          });

          console.log(`User ${user.id} subscription deleted, downgraded to free`);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        const customerId = invoice.customer;
        
        const user = await storage.getUserByStripeCustomerId(customerId);
        if (user) {
          await storage.createBillingRecord({
            userId: user.id,
            event: 'payment_failed',
            stripeEventId: event.id,
          });

          console.log(`Payment failed for user ${user.id}`);
        }
        break;
      }
    }
  }
}

import { Router, Request, Response } from "express";
import { getUncachableStripeClient } from "./stripeClient";
import { storage } from "./storage";
import { subscriptionPlans } from "@shared/schema";

export const billingRouter = Router();

const PLAN_TO_OPERATIONS: Record<string, number> = {
  free: 20,
  basic: 100,
  pro: 500,
  business: -1,
};

billingRouter.post("/create-checkout-session", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { plan } = req.body as { plan: "basic" | "pro" | "business" };
    
    if (!plan || !["basic", "pro", "business"].includes(plan)) {
      return res.status(400).json({ error: "Invalid plan. Must be basic, pro, or business." });
    }

    const stripe = await getUncachableStripeClient();

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || undefined,
        name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || undefined,
        metadata: {
          userId: user.id,
        },
      });
      customerId = customer.id;
      
      await storage.updateUserStripeInfo(user.id, { stripeCustomerId: customerId });
    }

    const products = await stripe.products.search({
      query: `name:'${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan'`,
    });

    let priceId: string;
    
    if (products.data.length > 0) {
      const productId = products.data[0].id;
      const prices = await stripe.prices.list({
        product: productId,
        active: true,
        limit: 1,
      });
      
      if (prices.data.length > 0) {
        priceId = prices.data[0].id;
      } else {
        return res.status(400).json({ error: `No active price found for ${plan} plan. Please run the seed script first.` });
      }
    } else {
      return res.status(400).json({ error: `Plan "${plan}" not found. Please run the seed script first.` });
    }

    const domain = process.env.REPLIT_DOMAINS?.split(",")[0] 
      ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
      : "http://localhost:5000";

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${domain}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${domain}/`,
      metadata: {
        userId: user.id,
        plan: plan,
      },
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Create checkout session error:", error);
    res.status(500).json({ 
      error: "Failed to create checkout session",
      details: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

billingRouter.post("/create-portal-session", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!user.stripeCustomerId) {
      return res.status(400).json({ error: "No subscription found" });
    }

    const stripe = await getUncachableStripeClient();
    
    const domain = process.env.REPLIT_DOMAINS?.split(",")[0] 
      ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
      : "http://localhost:5000";

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${domain}/`,
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Create portal session error:", error);
    res.status(500).json({ error: "Failed to create portal session" });
  }
});

billingRouter.get("/subscription", async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const dbUser = await storage.getUser(user.id);
    
    if (!dbUser?.stripeSubscriptionId) {
      return res.json({ 
        subscription: null,
        tier: dbUser?.subscriptionTier || "free",
        operationsUsed: dbUser?.operationsUsed || 0,
        operationsLimit: dbUser?.operationsLimit || 20,
      });
    }

    const stripe = await getUncachableStripeClient();
    const subscription = await stripe.subscriptions.retrieve(dbUser.stripeSubscriptionId);

    res.json({ 
      subscription: {
        id: subscription.id,
        status: subscription.status,
        currentPeriodEnd: (subscription as any).current_period_end,
        cancelAtPeriodEnd: (subscription as any).cancel_at_period_end,
      },
      tier: dbUser.subscriptionTier,
      operationsUsed: dbUser.operationsUsed,
      operationsLimit: dbUser.operationsLimit,
    });
  } catch (error) {
    console.error("Get subscription error:", error);
    res.status(500).json({ error: "Failed to get subscription" });
  }
});

billingRouter.get("/plans", async (req: Request, res: Response) => {
  try {
    const stripe = await getUncachableStripeClient();
    
    const products = await stripe.products.list({
      active: true,
      limit: 10,
    });

    const plansWithPrices = await Promise.all(
      products.data.map(async (product) => {
        const prices = await stripe.prices.list({
          product: product.id,
          active: true,
          limit: 1,
        });

        return {
          id: product.id,
          name: product.name,
          description: product.description,
          price: prices.data[0] ? {
            id: prices.data[0].id,
            unitAmount: prices.data[0].unit_amount,
            currency: prices.data[0].currency,
            interval: prices.data[0].recurring?.interval,
          } : null,
          metadata: product.metadata,
        };
      })
    );

    res.json({ plans: plansWithPrices.filter(p => p.price) });
  } catch (error) {
    console.error("Get plans error:", error);
    res.json({ plans: Object.entries(subscriptionPlans).map(([key, value]) => ({
      id: key,
      name: value.name,
      price: { unitAmount: value.price, currency: "gbp", interval: "month" },
    }))});
  }
});

export async function handleSubscriptionWebhook(event: any) {
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan;
        
        if (userId && plan) {
          const operationsLimit = PLAN_TO_OPERATIONS[plan] || 20;
          
          await storage.updateUserSubscription(
            userId,
            plan,
            session.customer,
            session.subscription
          );

          await storage.createBillingRecord({
            userId,
            event: "subscription_created",
            plan,
            stripeEventId: event.id,
          });
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        
        const user = await storage.getUserByStripeCustomerId(customerId);
        if (user) {
          const status = subscription.status;
          if (status === "canceled" || status === "unpaid") {
            await storage.updateUserSubscription(user.id, "free");
          }

          await storage.createBillingRecord({
            userId: user.id,
            event: `subscription_${status}`,
            stripeEventId: event.id,
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        
        const user = await storage.getUserByStripeCustomerId(customerId);
        if (user) {
          await storage.updateUserSubscription(user.id, "free");

          await storage.createBillingRecord({
            userId: user.id,
            event: "subscription_deleted",
            stripeEventId: event.id,
          });
        }
        break;
      }
    }
  } catch (error) {
    console.error("Webhook handling error:", error);
  }
}

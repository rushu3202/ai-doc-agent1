/**
 * Stripe Products Seed Script
 * 
 * This script creates the subscription products and prices in Stripe.
 * Run this once in development to set up your pricing plans.
 * 
 * Usage: npx tsx scripts/seed-products.ts
 */

import { getUncachableStripeClient } from "../server/stripeClient";

interface PlanConfig {
  name: string;
  description: string;
  priceInPence: number;
  metadata: Record<string, string>;
}

const plans: Record<string, PlanConfig> = {
  basic: {
    name: "Basic Plan",
    description: "100 AI operations per month. Perfect for individual users.",
    priceInPence: 900, // £9.00
    metadata: {
      tier: "basic",
      operationsLimit: "100",
    },
  },
  pro: {
    name: "Pro Plan",
    description: "500 AI operations per month. Great for power users and small teams.",
    priceInPence: 2900, // £29.00
    metadata: {
      tier: "pro",
      operationsLimit: "500",
    },
  },
  business: {
    name: "Business Plan",
    description: "Unlimited AI operations. For businesses and large teams.",
    priceInPence: 7900, // £79.00
    metadata: {
      tier: "business",
      operationsLimit: "-1",
    },
  },
};

async function seedProducts() {
  console.log("Starting Stripe products seed...\n");

  try {
    const stripe = await getUncachableStripeClient();

    for (const [key, plan] of Object.entries(plans)) {
      console.log(`Processing ${plan.name}...`);

      // Check if product already exists
      const existingProducts = await stripe.products.search({
        query: `name:'${plan.name}'`,
      });

      if (existingProducts.data.length > 0) {
        console.log(`  - ${plan.name} already exists (${existingProducts.data[0].id})`);
        
        // Check if it has an active price
        const prices = await stripe.prices.list({
          product: existingProducts.data[0].id,
          active: true,
          limit: 1,
        });

        if (prices.data.length > 0) {
          console.log(`  - Has active price: ${prices.data[0].id} (${prices.data[0].unit_amount! / 100} ${prices.data[0].currency.toUpperCase()})\n`);
        } else {
          console.log("  - No active price found, creating one...");
          const price = await stripe.prices.create({
            product: existingProducts.data[0].id,
            unit_amount: plan.priceInPence,
            currency: "gbp",
            recurring: { interval: "month" },
          });
          console.log(`  - Created price: ${price.id}\n`);
        }
        continue;
      }

      // Create product
      const product = await stripe.products.create({
        name: plan.name,
        description: plan.description,
        metadata: plan.metadata,
      });
      console.log(`  - Created product: ${product.id}`);

      // Create price
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: plan.priceInPence,
        currency: "gbp",
        recurring: { interval: "month" },
      });
      console.log(`  - Created price: ${price.id} (${plan.priceInPence / 100} GBP/month)\n`);
    }

    console.log("Stripe products seed completed successfully!");
    console.log("\nNext steps:");
    console.log("1. Products are now available in your Stripe dashboard");
    console.log("2. The webhook will sync these products to your database");
    console.log("3. Users can now subscribe via the upgrade buttons\n");

  } catch (error) {
    console.error("Error seeding products:", error);
    process.exit(1);
  }
}

seedProducts();

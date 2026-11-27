import Link from "next/link";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Pricing",
  description: "Simple, transparent pricing for Clipy.dev.",
};

const PLANS = [
  {
    name: "Hobby",
    price: "$0",
    period: "/mo",
    description: "For personal projects and experiments.",
    features: [
      "Unlimited static deployments",
      "1 concurrent build",
      "100 GB bandwidth",
      "Free *.clipy.dev subdomains",
      "Automatic HTTPS",
    ],
    cta: "Start free",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$20",
    period: "/mo",
    description: "For professionals shipping to production.",
    features: [
      "Everything in Hobby",
      "Custom domains",
      "5 concurrent builds",
      "1 TB bandwidth",
      "Password-protected previews",
      "Email support",
    ],
    cta: "Upgrade to Pro",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For teams with advanced needs.",
    features: [
      "Everything in Pro",
      "SSO / SAML",
      "Dedicated build capacity",
      "SLA & priority support",
      "Audit logs",
    ],
    cta: "Contact sales",
    highlighted: false,
  },
];

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          Simple, transparent pricing
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Start free. Upgrade when you grow.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "flex flex-col rounded-2xl border p-8",
              plan.highlighted
                ? "border-primary shadow-lg"
                : "border-border",
            )}
          >
            {plan.highlighted && (
              <span className="mb-4 w-fit rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                Most popular
              </span>
            )}
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-4xl font-bold">{plan.price}</span>
              <span className="text-muted-foreground">{plan.period}</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {plan.description}
            </p>
            <ul className="mt-6 flex-1 space-y-3">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-green-500" />
                  {f}
                </li>
              ))}
            </ul>
            <Link href="/login" className="mt-8">
              <Button
                className="w-full"
                variant={plan.highlighted ? "default" : "outline"}
              >
                {plan.cta}
              </Button>
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
}

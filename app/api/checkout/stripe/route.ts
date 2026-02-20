import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";
import { PLANS } from "@/lib/plans";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-04-10",
});

export async function POST(req: NextRequest) {
  try {
    const { planId } = await req.json();
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 400 });

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: plan.stripe.priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_URL}/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${process.env.NEXT_PUBLIC_URL}/planos`,
      metadata:    { planSlug: plan.id },
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("[checkout/stripe]", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

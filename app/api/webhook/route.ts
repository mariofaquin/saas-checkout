import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { createSupabaseAdmin } from "@/lib/supabase";
import { sendEmail } from "@/lib/email";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2024-04-10" });

// ── Tipo interno normalizado ──────────────────────────────────
interface NormalizedEvent {
  type: "payment.confirmed" | "payment.failed" | "subscription.canceled" | "subscription.updated" | "unknown";
  email?:          string;
  customerId?:     string;
  subscriptionId?: string;
  paymentId?:      string;
  planSlug?:       string;
  amount?:         number;
  paymentMethod?:  string;
  periodStart?:    string;
  periodEnd?:      string;
  boletoUrl?:      string;
  pixQrcode?:      string;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const provider = detectProvider(req);

  try {
    if (provider === "stripe") return await handleStripe(req, rawBody);
    if (provider === "asaas")  return await handleAsaas(rawBody);
    return NextResponse.json({ error: "Provider não identificado" }, { status: 400 });
  } catch (err: any) {
    console.error("[webhook]", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function detectProvider(req: NextRequest): "stripe" | "asaas" | null {
  if (req.headers.get("stripe-signature"))    return "stripe";
  if (req.headers.get("asaas-access-token"))  return "asaas";
  const h = req.headers.get("x-webhook-provider");
  if (h === "stripe" || h === "asaas") return h;
  return null;
}

// ── Stripe ───────────────────────────────────────────────────
async function handleStripe(req: NextRequest, rawBody: string) {
  const sig = req.headers.get("stripe-signature")!;
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 400 });
  }
  await processEvent(normalizeStripe(event), "stripe", event.id, event);
  return NextResponse.json({ received: true });
}

function normalizeStripe(event: Stripe.Event): NormalizedEvent {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      return { type: "payment.confirmed", email: s.customer_details?.email ?? undefined, customerId: s.customer as string, subscriptionId: s.subscription as string, planSlug: s.metadata?.planSlug, paymentMethod: "card" };
    }
    case "invoice.payment_succeeded": {
      const i = event.data.object as Stripe.Invoice;
      return { type: "payment.confirmed", customerId: i.customer as string, subscriptionId: i.subscription as string, paymentId: i.payment_intent as string, amount: (i.amount_paid ?? 0) / 100, periodStart: i.period_start ? new Date(i.period_start * 1000).toISOString() : undefined, periodEnd: i.period_end ? new Date(i.period_end * 1000).toISOString() : undefined };
    }
    case "invoice.payment_failed": {
      const i = event.data.object as Stripe.Invoice;
      return { type: "payment.failed", customerId: i.customer as string, subscriptionId: i.subscription as string };
    }
    case "customer.subscription.deleted": {
      const s = event.data.object as Stripe.Subscription;
      return { type: "subscription.canceled", customerId: s.customer as string, subscriptionId: s.id };
    }
    case "customer.subscription.updated": {
      const s = event.data.object as Stripe.Subscription;
      return { type: "subscription.updated", customerId: s.customer as string, subscriptionId: s.id, periodStart: new Date(s.current_period_start * 1000).toISOString(), periodEnd: new Date(s.current_period_end * 1000).toISOString() };
    }
    default: return { type: "unknown" };
  }
}

// ── Asaas ────────────────────────────────────────────────────
async function handleAsaas(rawBody: string) {
  const payload  = JSON.parse(rawBody);
  const eventId  = payload.id ?? payload.payment?.id ?? crypto.randomUUID();
  await processEvent(normalizeAsaas(payload), "asaas", eventId, payload);
  return NextResponse.json({ received: true });
}

function normalizeAsaas(payload: any): NormalizedEvent {
  const p = payload.payment ?? {};
  switch (payload.event) {
    case "PAYMENT_CONFIRMED":
    case "PAYMENT_RECEIVED":
      return { type: "payment.confirmed", customerId: p.customer, subscriptionId: p.subscription, paymentId: p.id, amount: p.value, paymentMethod: mapAsaasMethod(p.billingType), boletoUrl: p.bankSlipUrl, pixQrcode: p.pixQrCodeId };
    case "PAYMENT_OVERDUE":
    case "PAYMENT_REFUSED":
      return { type: "payment.failed", customerId: p.customer, subscriptionId: p.subscription };
    case "SUBSCRIPTION_DELETED":
      return { type: "subscription.canceled", subscriptionId: payload.subscription?.id, customerId: payload.subscription?.customer };
    default:
      return { type: "unknown" };
  }
}

function mapAsaasMethod(t: string) {
  return ({ BOLETO: "boleto", PIX: "pix", CREDIT_CARD: "card" } as Record<string, string>)[t] ?? "unknown";
}

// ── Processamento central ────────────────────────────────────
async function processEvent(event: NormalizedEvent, provider: "stripe" | "asaas", eventId: string, raw: object) {
  const supabase = createSupabaseAdmin();

  // Idempotência
  const { data: existing } = await supabase.from("webhook_events").select("id,processed").eq("event_id", eventId).maybeSingle();
  if (existing?.processed) { console.log(`[webhook] Já processado: ${eventId}`); return; }

  const { data: log } = await supabase.from("webhook_events")
    .upsert({ event_id: eventId, provider, event_type: event.type, payload: raw, processed: false })
    .select("id").single();

  try {
    switch (event.type) {
      case "payment.confirmed":    await onConfirmed(event, provider, supabase);   break;
      case "payment.failed":       await onFailed(event, supabase);                break;
      case "subscription.canceled":await onCanceled(event, supabase);              break;
      case "subscription.updated": await onUpdated(event, supabase);               break;
    }
    await supabase.from("webhook_events").update({ processed: true, processed_at: new Date().toISOString() }).eq("id", log!.id);
  } catch (err: any) {
    await supabase.from("webhook_events").update({ error: err.message }).eq("id", log!.id);
    throw err;
  }
}

// ── Handlers ─────────────────────────────────────────────────
async function onConfirmed(event: NormalizedEvent, provider: "stripe" | "asaas", supabase: any) {
  const userId  = await getOrCreateUser(event, provider, supabase);
  if (!userId) throw new Error("Não foi possível obter/criar usuário");

  const planId  = await getPlanId(event, supabase);
  const isFirst = await isFirstSubscription(userId, supabase);

  const { data: sub } = await supabase.from("subscriptions").upsert({
    user_id: userId, plan_id: planId, provider,
    provider_sub_id: event.subscriptionId, provider_customer_id: event.customerId,
    status: "active", current_period_start: event.periodStart ?? new Date().toISOString(), current_period_end: event.periodEnd,
  }, { onConflict: "provider_sub_id" }).select("id").single();

  if (event.paymentId) {
    await supabase.from("payments").upsert({
      subscription_id: sub?.id, user_id: userId, provider,
      provider_payment_id: event.paymentId, amount: event.amount ?? 0,
      currency: "BRL", payment_method: event.paymentMethod, status: "paid",
      paid_at: new Date().toISOString(), boleto_url: event.boletoUrl, pix_qrcode: event.pixQrcode,
    }, { onConflict: "provider_payment_id" });
  }

  // E-mails
  if (isFirst && event.email) {
    await sendEmail({ userId, toEmail: event.email, template: "welcome", data: { planSlug: event.planSlug } });

    // Gera magic link para primeiro acesso
    const { data: linkData } = await supabase.auth.admin.generateLink({
      type: "magiclink", email: event.email,
      options: { redirectTo: `${process.env.NEXT_PUBLIC_URL}/dashboard` },
    });
    if (linkData?.properties?.action_link) {
      await sendEmail({ userId, toEmail: event.email, template: "magic_link", data: { magicLinkUrl: linkData.properties.action_link } });
    }
  } else if (event.email) {
    await sendEmail({ userId, toEmail: event.email, template: "payment_confirmed", data: { amount: event.amount?.toFixed(2).replace(".", ","), paymentMethod: event.paymentMethod, periodEnd: event.periodEnd } });
  }

  await dispatchExternal("payment.confirmed", { userId, provider, subscriptionId: event.subscriptionId });
}

async function onFailed(event: NormalizedEvent, supabase: any) {
  await supabase.from("subscriptions").update({ status: "past_due" }).eq("provider_sub_id", event.subscriptionId);
  const { data: sub } = await supabase.from("subscriptions").select("user_id,customers(email)").eq("provider_sub_id", event.subscriptionId).single();
  if (sub) {
    await sendEmail({ userId: sub.user_id, toEmail: (sub.customers as any)?.email, template: "payment_failed", data: {} });
    await dispatchExternal("payment.failed", { userId: sub.user_id });
  }
}

async function onCanceled(event: NormalizedEvent, supabase: any) {
  await supabase.from("subscriptions").update({ status: "canceled", canceled_at: new Date().toISOString() }).eq("provider_sub_id", event.subscriptionId);
  await dispatchExternal("subscription.canceled", { subscriptionId: event.subscriptionId });
}

async function onUpdated(event: NormalizedEvent, supabase: any) {
  await supabase.from("subscriptions").update({ current_period_start: event.periodStart, current_period_end: event.periodEnd }).eq("provider_sub_id", event.subscriptionId);
}

// ── Helpers ──────────────────────────────────────────────────
async function getOrCreateUser(event: NormalizedEvent, provider: "stripe" | "asaas", supabase: any): Promise<string | null> {
  const col = provider === "stripe" ? "stripe_customer_id" : "asaas_customer_id";

  if (event.customerId) {
    const { data } = await supabase.from("customers").select("id").eq(col, event.customerId).maybeSingle();
    if (data) return data.id;
  }
  if (event.email) {
    const { data } = await supabase.from("customers").select("id").eq("email", event.email).maybeSingle();
    if (data) {
      await supabase.from("customers").update({ [col]: event.customerId }).eq("id", data.id);
      return data.id;
    }
    const { data: newUser, error } = await supabase.auth.admin.createUser({ email: event.email, email_confirm: true, user_metadata: { created_by: "webhook" } });
    if (error || !newUser.user) { console.error("[webhook] createUser:", error); return null; }
    await supabase.from("customers").update({ [col]: event.customerId }).eq("id", newUser.user.id);
    return newUser.user.id;
  }
  return null;
}

async function getPlanId(event: NormalizedEvent, supabase: any): Promise<string> {
  if (event.planSlug) {
    const { data } = await supabase.from("plans").select("id").eq("slug", event.planSlug).single();
    if (data) return data.id;
  }
  const { data } = await supabase.from("plans").select("id").eq("slug", "pro").single();
  return data!.id;
}

async function isFirstSubscription(userId: string, supabase: any): Promise<boolean> {
  const { count } = await supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("user_id", userId);
  return (count ?? 0) === 0;
}

async function dispatchExternal(eventType: string, payload: object) {
  const url = process.env.EXTERNAL_WEBHOOK_URL;
  if (!url) return;
  for (let i = 1; i <= 3; i++) {
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-webhook-secret": process.env.EXTERNAL_WEBHOOK_SECRET ?? "" }, body: JSON.stringify({ event: eventType, timestamp: new Date().toISOString(), ...payload }) });
      if (res.ok) return;
    } catch {}
    if (i < 3) await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, i - 1)));
  }
  console.error(`[external-webhook] Falhou após 3 tentativas: ${eventType}`);
}

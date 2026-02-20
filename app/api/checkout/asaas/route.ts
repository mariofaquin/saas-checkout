import { NextRequest, NextResponse } from "next/server";
import { PLANS } from "@/lib/plans";

export async function POST(req: NextRequest) {
  try {
    const { planId, customerData } = await req.json();
    const plan = PLANS.find((p) => p.id === planId);
    if (!plan) return NextResponse.json({ error: "Plano não encontrado" }, { status: 400 });

    // Cria ou reutiliza customer no Asaas
    const customerRes = await fetch(`${process.env.ASAAS_BASE_URL}/customers`, {
      method:  "POST",
      headers: {
        "access_token": process.env.ASAAS_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name:        customerData?.name ?? "Cliente",
        email:       customerData?.email,
        cpfCnpj:     customerData?.document,
        mobilePhone: customerData?.phone,
      }),
    });
    const customer = await customerRes.json();

    // Cria assinatura
    const subRes = await fetch(`${process.env.ASAAS_BASE_URL}/subscriptions`, {
      method:  "POST",
      headers: {
        "access_token": process.env.ASAAS_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer:    customer.id,
        billingType: "UNDEFINED",           // Usuário escolhe: PIX, Boleto ou Cartão
        value:       plan.price,
        nextDueDate: new Date().toISOString().split("T")[0],
        cycle:       "MONTHLY",
        description: `Plano ${plan.name} — SeuProduto`,
        externalReference: plan.id,
      }),
    });
    const sub = await subRes.json();

    return NextResponse.json({ invoiceUrl: sub.invoiceUrl ?? sub.bankSlipUrl });
  } catch (err: any) {
    console.error("[checkout/asaas]", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

"use client";
import { useState } from "react";
import { PLANS, PAYMENT_PROVIDER, type PlanId } from "@/lib/plans";

export default function PlanosPage() {
  const [selected, setSelected]   = useState<PlanId>("pro");
  const [provider, setProvider]   = useState(PAYMENT_PROVIDER);
  const [loading, setLoading]     = useState<PlanId | null>(null);
  const [feedback, setFeedback]   = useState("");

  async function handleCheckout(planId: PlanId) {
    setLoading(planId);
    setFeedback("Iniciando checkout...");
    try {
      const res = await fetch(`/api/checkout/${provider}`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro desconhecido");

      const redirectUrl = data.url ?? data.invoiceUrl;
      if (redirectUrl) window.location.href = redirectUrl;
    } catch (err: any) {
      setFeedback("Erro: " + err.message);
      setTimeout(() => setFeedback(""), 4000);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div style={s.root}>
      {/* Header */}
      <header style={s.header}>
        <div style={s.logo}>⬡ SeuProduto</div>
        <div style={s.toggle}>
          {(["stripe", "asaas"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setProvider(p)}
              style={{ ...s.toggleBtn, ...(provider === p ? s.toggleActive : {}) }}
            >
              {p === "stripe" ? "🌐 Stripe" : "🇧🇷 Asaas"}
            </button>
          ))}
        </div>
      </header>

      <main style={s.main}>
        <h1 style={s.title}>Escolha seu plano</h1>
        <p style={s.sub}>
          Pagamento via <strong>{provider === "stripe" ? "Stripe" : "Asaas (PIX · Boleto · Cartão)"}</strong>
        </p>

        {feedback && <div style={s.toast}>{feedback}</div>}

        <div style={s.grid}>
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              onClick={() => setSelected(plan.id)}
              style={{
                ...s.card,
                borderColor: selected === plan.id ? plan.color : "transparent",
                boxShadow: plan.highlight
                  ? `0 0 0 2px ${plan.color}44, 0 8px 32px ${plan.color}22`
                  : selected === plan.id
                  ? `0 0 0 2px ${plan.color}55`
                  : "0 2px 12px #0003",
                transform: plan.highlight ? "scale(1.04)" : "scale(1)",
              }}
            >
              {plan.highlight && (
                <div style={{ ...s.badge, background: plan.color }}>
                  ⭐ Mais popular
                </div>
              )}

              <div style={{ ...s.planDot, color: plan.color }}>◆</div>
              <h2 style={s.planName}>{plan.name}</h2>
              <p style={s.planDesc}>{plan.description}</p>

              <div style={s.priceRow}>
                <span style={s.currency}>R$</span>
                <span style={{ ...s.amount, color: plan.color }}>{plan.price}</span>
                <span style={s.period}>/{plan.period}</span>
              </div>

              <ul style={s.featureList}>
                {plan.features.map((f) => (
                  <li key={f} style={s.featureItem}>
                    <span style={{ color: plan.color }}>✓</span> {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={(e) => { e.stopPropagation(); handleCheckout(plan.id); }}
                disabled={loading !== null}
                style={{
                  ...s.btn,
                  background: selected === plan.id ? plan.color : "#ffffff14",
                  color:      selected === plan.id ? "#0f172a" : "#e2e8f0",
                  opacity:    loading !== null ? 0.7 : 1,
                }}
              >
                {loading === plan.id ? "Aguarde..." : "Contratar agora →"}
              </button>
            </div>
          ))}
        </div>

        <p style={s.hint}>
          🔒 Pagamento 100% seguro · Cancele quando quiser · Suporte em português
        </p>
      </main>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root:        { minHeight: "100vh", background: "#080f1a", color: "#e2e8f0", fontFamily: "'Segoe UI', sans-serif" },
  header:      { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 40px", borderBottom: "1px solid #1e293b", flexWrap: "wrap", gap: 12 },
  logo:        { fontSize: 22, fontWeight: 900, color: "#818CF8" },
  toggle:      { display: "flex", gap: 6 },
  toggleBtn:   { padding: "7px 16px", borderRadius: 8, border: "1px solid #1e293b", background: "transparent", color: "#64748b", fontSize: 13, cursor: "pointer" },
  toggleActive:{ background: "#1e293b", color: "#e2e8f0", borderColor: "#334155" },
  main:        { maxWidth: 1060, margin: "0 auto", padding: "56px 24px" },
  title:       { fontSize: 38, fontWeight: 900, letterSpacing: -1, marginBottom: 10, background: "linear-gradient(135deg,#e2e8f0,#818CF8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  sub:         { color: "#64748b", fontSize: 16, marginBottom: 40 },
  toast:       { background: "#1e293b", color: "#94a3b8", borderRadius: 10, padding: "12px 20px", marginBottom: 24, fontSize: 14 },
  grid:        { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))", gap: 22, alignItems: "start" },
  card:        { background: "#0f1e2f", borderRadius: 18, border: "2px solid transparent", padding: 30, cursor: "pointer", transition: "all .2s", position: "relative" },
  badge:       { position: "absolute", top: -13, left: "50%", transform: "translateX(-50%)", padding: "4px 16px", borderRadius: 20, fontSize: 12, fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap" },
  planDot:     { fontSize: 26, marginBottom: 14 },
  planName:    { fontSize: 22, fontWeight: 800, marginBottom: 4 },
  planDesc:    { color: "#64748b", fontSize: 13, marginBottom: 22 },
  priceRow:    { display: "flex", alignItems: "baseline", gap: 4, marginBottom: 22 },
  currency:    { fontSize: 16, color: "#94a3b8" },
  amount:      { fontSize: 46, fontWeight: 900, lineHeight: 1 },
  period:      { fontSize: 14, color: "#64748b" },
  featureList: { listStyle: "none", padding: 0, margin: "0 0 26px", display: "flex", flexDirection: "column", gap: 9 },
  featureItem: { fontSize: 14, color: "#94a3b8", display: "flex", gap: 8 },
  btn:         { width: "100%", padding: "13px", borderRadius: 10, border: "none", fontWeight: 700, fontSize: 15, transition: "all .2s" },
  hint:        { textAlign: "center", color: "#334155", fontSize: 13, marginTop: 36 },
};

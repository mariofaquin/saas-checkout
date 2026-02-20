"use client";
import { useState } from "react";
import { createSupabaseBrowser } from "@/lib/supabase";

export default function LoginPage() {
  const [email,   setEmail]   = useState("");
  const [otp,     setOtp]     = useState("");
  const [step,    setStep]    = useState<"email" | "otp" | "done">("email");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const supabase = createSupabaseBrowser();

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) setError("E-mail não encontrado. Contrate um plano primeiro.");
    else setStep("otp");
    setLoading(false);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: "email" });
    if (error) setError("Código inválido ou expirado.");
    else { setStep("done"); window.location.href = "/dashboard"; }
    setLoading(false);
  }

  return (
    <div style={s.root}>
      <div style={s.card}>
        <div style={s.logo}>⬡</div>
        <h1 style={s.title}>
          {step === "email" && "Entrar na plataforma"}
          {step === "otp"   && "Confirme seu e-mail"}
          {step === "done"  && "Redirecionando..."}
        </h1>
        <p style={s.sub}>
          {step === "email" && "Digite o e-mail usado na contratação"}
          {step === "otp"   && `Código enviado para ${email}`}
        </p>

        {error && <div style={s.error}>{error}</div>}

        {step === "email" && (
          <form onSubmit={handleSend} style={s.form}>
            <input type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required style={s.input} />
            <button type="submit" disabled={loading} style={s.btn}>
              {loading ? "Enviando..." : "Continuar →"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerify} style={s.form}>
            <input
              type="text" placeholder="000000"
              value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6} required
              style={{ ...s.input, letterSpacing: 10, textAlign: "center", fontSize: 26 }}
            />
            <button type="submit" disabled={loading} style={s.btn}>
              {loading ? "Verificando..." : "Entrar"}
            </button>
            <button type="button" onClick={() => setStep("email")} style={s.ghost}>
              ← Usar outro e-mail
            </button>
          </form>
        )}

        {step === "done" && <div style={{ textAlign: "center", fontSize: 48 }}>✅</div>}

        <p style={s.hint}>
          Ainda não tem conta? <a href="/planos" style={{ color: "#818CF8" }}>Ver planos</a>
        </p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root:  { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080f1a" },
  card:  { background: "#0f1e2f", borderRadius: 20, padding: "48px 40px", width: "100%", maxWidth: 420, border: "1px solid #1e293b", boxShadow: "0 24px 64px #000a" },
  logo:  { fontSize: 36, textAlign: "center", marginBottom: 24, color: "#818CF8" },
  title: { fontSize: 24, fontWeight: 800, color: "#e2e8f0", textAlign: "center", marginBottom: 8 },
  sub:   { color: "#64748b", textAlign: "center", fontSize: 14, marginBottom: 28 },
  error: { background: "#450a0a", color: "#fca5a5", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 },
  form:  { display: "flex", flexDirection: "column", gap: 12 },
  input: { background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 10, padding: "14px 16px", color: "#e2e8f0", fontSize: 16 },
  btn:   { background: "#818CF8", color: "#0f172a", fontWeight: 700, fontSize: 16, borderRadius: 10, padding: "14px", border: "none" },
  ghost: { background: "transparent", color: "#64748b", border: "none", fontSize: 14, cursor: "pointer", padding: "8px 0" },
  hint:  { color: "#334155", fontSize: 13, textAlign: "center", marginTop: 24 },
};

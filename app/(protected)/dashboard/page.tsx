import { requireActiveSubscription } from "@/lib/auth";

export default async function DashboardPage() {
  const { session, sub } = await requireActiveSubscription();
  const user      = session.user;
  const firstName = user.email?.split("@")[0] ?? "usuário";
  const renewDate = sub.current_period_end
    ? new Date(sub.current_period_end).toLocaleDateString("pt-BR") : "—";
  const features: string[] = sub.features ?? [];

  return (
    <div style={s.root}>
      <header style={s.header}>
        <div style={s.logo}>⬡ SeuProduto</div>
        <div style={s.headerRight}>
          <span style={s.email}>{user.email}</span>
          <form action="/api/auth/signout" method="POST">
            <button style={s.signout}>Sair</button>
          </form>
        </div>
      </header>

      <main style={s.main}>
        <h1 style={s.welcome}>Olá, {firstName} 👋</h1>
        <p style={s.sub}>Bem-vindo à sua área de membros</p>

        {/* Card da assinatura */}
        <div style={s.subCard}>
          <div style={s.badge}>✓ Assinatura ativa</div>
          <div style={s.planName}>{sub.plan_name}</div>
          <div style={s.planMeta}>R$ {sub.price_brl}/mês · Renova em {renewDate}</div>

          {features.length > 0 && (
            <div style={s.features}>
              {features.map((f: string) => (
                <span key={f} style={s.feature}>✓ {f}</span>
              ))}
            </div>
          )}
        </div>

        {/* Área de conteúdo — adicione seus módulos aqui */}
        <div style={s.placeholder}>
          <p style={{ color: "#334155", textAlign: "center" }}>
            🚀 Seu conteúdo e funcionalidades vão aqui
          </p>
        </div>
      </main>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root:        { minHeight: "100vh", background: "#080f1a", color: "#e2e8f0", fontFamily: "'Segoe UI', sans-serif" },
  header:      { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 40px", borderBottom: "1px solid #1e293b", flexWrap: "wrap", gap: 12 },
  logo:        { fontSize: 20, fontWeight: 900, color: "#818CF8" },
  headerRight: { display: "flex", alignItems: "center", gap: 16 },
  email:       { color: "#64748b", fontSize: 14 },
  signout:     { background: "#1e293b", color: "#94a3b8", border: "none", borderRadius: 8, padding: "8px 16px", cursor: "pointer", fontSize: 14 },
  main:        { maxWidth: 860, margin: "0 auto", padding: "52px 24px" },
  welcome:     { fontSize: 36, fontWeight: 900, letterSpacing: -1, marginBottom: 8, background: "linear-gradient(135deg,#e2e8f0,#818CF8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" },
  sub:         { color: "#64748b", marginBottom: 36 },
  subCard:     { background: "#0f1e2f", borderRadius: 16, padding: 32, border: "1px solid #1e293b", marginBottom: 24 },
  badge:       { display: "inline-block", background: "#14532d", color: "#86efac", borderRadius: 20, padding: "4px 14px", fontSize: 12, fontWeight: 700, marginBottom: 18 },
  planName:    { fontSize: 26, fontWeight: 800, marginBottom: 6 },
  planMeta:    { color: "#64748b", fontSize: 14, marginBottom: 22 },
  features:    { display: "flex", flexWrap: "wrap", gap: 10 },
  feature:     { background: "#1e293b", borderRadius: 8, padding: "6px 14px", fontSize: 13, color: "#94a3b8" },
  placeholder: { background: "#0f1e2f", borderRadius: 16, padding: "60px 32px", border: "1px dashed #1e293b" },
};

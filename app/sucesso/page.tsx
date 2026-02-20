export default function SucessoPage() {
  return (
    <div style={s.root}>
      <div style={s.card}>
        <div style={s.icon}>🎉</div>
        <h1 style={s.title}>Pagamento confirmado!</h1>
        <p style={s.sub}>
          Sua assinatura foi ativada com sucesso.<br/>
          Em alguns instantes você receberá um e-mail com o link de acesso.
        </p>
        <a href="/login" style={s.btn}>Ir para o login →</a>
        <p style={s.hint}>Não recebeu o e-mail? Verifique a caixa de spam.</p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  root:  { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#080f1a" },
  card:  { background: "#0f1e2f", borderRadius: 20, padding: "56px 48px", maxWidth: 460, width: "100%", textAlign: "center", border: "1px solid #1e293b" },
  icon:  { fontSize: 56, marginBottom: 24 },
  title: { fontSize: 28, fontWeight: 900, color: "#e2e8f0", marginBottom: 14 },
  sub:   { color: "#94a3b8", fontSize: 15, lineHeight: 1.7, marginBottom: 32 },
  btn:   { display: "inline-block", background: "#818CF8", color: "#0f172a", fontWeight: 700, fontSize: 16, padding: "13px 32px", borderRadius: 10, textDecoration: "none", marginBottom: 20 },
  hint:  { color: "#334155", fontSize: 13 },
};

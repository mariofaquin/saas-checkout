const URL = process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000";

function base(content: string, preheader = "") {
  return `<!DOCTYPE html><html lang="pt-BR">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  body{margin:0;padding:0;background:#080f1a;font-family:'Segoe UI',Arial,sans-serif}
  .wrap{max-width:580px;margin:0 auto;padding:40px 16px}
  .card{background:#0f1e2f;border-radius:16px;padding:40px;border:1px solid #1e293b}
  .logo{font-size:26px;font-weight:900;color:#818CF8;margin-bottom:32px}
  h1{color:#e2e8f0;font-size:22px;font-weight:800;margin:0 0 12px}
  p{color:#94a3b8;font-size:15px;line-height:1.7;margin:0 0 18px}
  a.btn{display:inline-block;background:#818CF8;color:#0f172a!important;font-weight:700;
        font-size:15px;text-decoration:none;padding:13px 30px;border-radius:10px;margin:4px 0 20px}
  a.btn-red{background:#ef4444}
  .box{background:#080f1a;border-radius:12px;padding:20px 24px;border:1px solid #1e293b;margin:20px 0}
  .row{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid #1e293b}
  .row:last-child{border:none}
  .lbl{color:#64748b;font-size:13px} .val{color:#e2e8f0;font-size:13px;font-weight:600}
  .badge-ok{display:inline-block;background:#14532d;color:#86efac;border-radius:20px;padding:4px 14px;font-size:12px;font-weight:700;margin-bottom:18px}
  .badge-err{display:inline-block;background:#450a0a;color:#fca5a5;border-radius:20px;padding:4px 14px;font-size:12px;font-weight:700;margin-bottom:18px}
  ul.feats{list-style:none;padding:0;margin:14px 0 0}
  ul.feats li{color:#94a3b8;font-size:14px;padding:3px 0}
  ul.feats li::before{content:"✓ ";color:#6EE7B7;font-weight:700}
  hr{border:none;border-top:1px solid #1e293b;margin:28px 0}
  .foot{color:#334155;font-size:12px;text-align:center;line-height:1.7}
  .foot a{color:#334155}
</style>
</head>
<body>
${preheader ? `<div style="display:none;max-height:0;overflow:hidden">${preheader}</div>` : ""}
<div class="wrap"><div class="card">
  <div class="logo">⬡ SeuProduto</div>
  ${content}
  <hr/>
  <div class="foot">
    Você recebeu este e-mail por realizar uma compra em SeuProduto.<br/>
    <a href="#">Cancelar recebimento</a> &nbsp;·&nbsp;
    <a href="${URL}/privacidade">Política de privacidade</a>
  </div>
</div></div>
</body></html>`;
}

export function templateWelcome(d: Record<string, any>) {
  const nome     = (d.email as string)?.split("@")[0] ?? "você";
  const planName = d.planName ?? "Pro";
  const feats: string[] = d.features ?? [];
  return base(`
    <h1>Bem-vindo, ${nome}! 🎉</h1>
    <p>Sua conta foi criada com sucesso. Estamos felizes em ter você na plataforma.</p>
    <div class="box">
      <div style="color:#818CF8;font-size:18px;font-weight:800;margin-bottom:4px">Plano ${planName}</div>
      <div style="color:#64748b;font-size:13px">Ativo e pronto para uso</div>
      ${feats.length ? `<ul class="feats">${feats.map(f => `<li>${f}</li>`).join("")}</ul>` : ""}
    </div>
    <p>Use o botão abaixo para acessar sua conta.</p>
    <a href="${URL}/login" class="btn">Acessar minha conta →</a>
  `, `Sua conta ${planName} está ativa!`);
}

export function templatePaymentConfirmed(d: Record<string, any>) {
  const planName = d.planName ?? "Pro";
  const amount   = d.amount   ?? "197,00";
  const method   = d.paymentMethod ?? "Cartão de crédito";
  const renewDate = d.periodEnd
    ? new Date(d.periodEnd).toLocaleDateString("pt-BR") : "—";
  return base(`
    <div class="badge-ok">✓ Pagamento aprovado</div>
    <h1>Pagamento confirmado</h1>
    <p>Seu pagamento foi processado com sucesso.</p>
    <div class="box">
      <div class="row"><span class="lbl">Plano</span><span class="val">${planName}</span></div>
      <div class="row"><span class="lbl">Valor</span><span class="val">R$ ${amount}</span></div>
      <div class="row"><span class="lbl">Pagamento</span><span class="val">${method}</span></div>
      <div class="row"><span class="lbl">Próxima renovação</span><span class="val">${renewDate}</span></div>
    </div>
    <a href="${URL}/dashboard" class="btn">Ir para o dashboard →</a>
    ${d.invoiceUrl ? `<p style="font-size:13px;color:#64748b"><a href="${d.invoiceUrl}" style="color:#818CF8">Ver recibo</a></p>` : ""}
  `, `R$ ${amount} confirmado.`);
}

export function templatePaymentFailed(d: Record<string, any>) {
  const planName = d.planName ?? "Pro";
  const reason   = d.reason   ?? "Recusado pelo banco";
  const retryUrl = d.retryUrl ?? `${URL}/billing`;
  return base(`
    <div class="badge-err">⚠ Pagamento não aprovado</div>
    <h1>Problema com seu pagamento</h1>
    <p>O pagamento do plano <strong style="color:#e2e8f0">${planName}</strong> falhou.<br/>Motivo: <em>${reason}</em>.</p>
    <p>Sua conta será suspensa em <strong style="color:#fca5a5">3 dias</strong> se não regularizar.</p>
    <a href="${retryUrl}" class="btn btn-red">Atualizar forma de pagamento →</a>
  `, "Ação necessária: regularize seu pagamento.");
}

export function templateMagicLink(d: Record<string, any>) {
  const link      = d.magicLinkUrl ?? `${URL}/login`;
  const expiresIn = d.expiresIn    ?? "10 minutos";
  return base(`
    <h1>Seu link de acesso 🔑</h1>
    <p>Clique abaixo para entrar. O link expira em <strong style="color:#e2e8f0">${expiresIn}</strong>.</p>
    <a href="${link}" class="btn">Entrar agora →</a>
    <p style="font-size:13px;color:#64748b">Se não solicitou, ignore este e-mail.</p>
    <div class="box" style="margin-top:0">
      <p style="font-size:12px;color:#475569;margin:0">
        Ou copie e cole no navegador:<br/>
        <span style="color:#818CF8;word-break:break-all">${link}</span>
      </p>
    </div>
  `, "Seu link de acesso seguro — expira em 10 minutos.");
}

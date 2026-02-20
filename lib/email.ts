import { Resend } from "resend";
import { createSupabaseAdmin } from "./supabase";
import {
  templateWelcome,
  templatePaymentConfirmed,
  templatePaymentFailed,
  templateMagicLink,
} from "./email-templates";

const resend = new Resend(process.env.RESEND_API_KEY);

export type EmailTemplate =
  | "welcome"
  | "payment_confirmed"
  | "payment_failed"
  | "magic_link";

const SUBJECTS: Record<EmailTemplate, string> = {
  welcome:           "🎉 Bem-vindo! Sua conta está pronta",
  payment_confirmed: "✅ Pagamento confirmado — acesse agora",
  payment_failed:    "⚠️ Problema com seu pagamento",
  magic_link:        "🔑 Seu link de acesso",
};

function render(template: EmailTemplate, data: Record<string, any>): string {
  switch (template) {
    case "welcome":           return templateWelcome(data);
    case "payment_confirmed": return templatePaymentConfirmed(data);
    case "payment_failed":    return templatePaymentFailed(data);
    case "magic_link":        return templateMagicLink(data);
  }
}

export async function sendEmail({
  userId,
  toEmail,
  template,
  data = {},
}: {
  userId:   string;
  toEmail:  string;
  template: EmailTemplate;
  data?:    Record<string, any>;
}) {
  const supabase = createSupabaseAdmin();

  // Deduplicação — bloqueia reenvio nos últimos 5 min
  const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: dup } = await supabase
    .from("email_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("template", template)
    .gte("sent_at", since)
    .maybeSingle();

  if (dup) {
    console.log(`[email] Duplicata bloqueada: ${template} → ${toEmail}`);
    return;
  }

  try {
    const { data: sent, error } = await resend.emails.send({
      from:    `${process.env.EMAIL_FROM_NAME} <${process.env.EMAIL_FROM}>`,
      to:      toEmail,
      subject: SUBJECTS[template],
      html:    render(template, { ...data, email: toEmail }),
    });

    if (error) throw new Error(error.message);

    await supabase.from("email_logs").insert({
      user_id: userId, to_email: toEmail, template,
      status: "sent", provider: "resend", external_id: sent?.id, metadata: data,
    });
  } catch (err: any) {
    await supabase.from("email_logs").insert({
      user_id: userId, to_email: toEmail, template,
      status: "failed", metadata: { error: err.message },
    });
    console.error(`[email] Falha: ${template} →`, err.message);
    // Não propaga — falha de e-mail não derruba o webhook
  }
}

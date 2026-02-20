# SaaS Checkout — Next.js + Supabase + Stripe/Asaas

Sistema completo de contratação de planos com pagamento via Stripe ou Asaas,
autenticação pós-pagamento e integração com Supabase.

## Estrutura

```
saas-checkout/
├── app/
│   ├── (auth)/login/           # Tela de login com OTP
│   ├── (protected)/dashboard/  # Área logada (exige assinatura ativa)
│   ├── api/
│   │   ├── checkout/stripe/    # Cria sessão Stripe
│   │   ├── checkout/asaas/     # Cria cobrança Asaas
│   │   ├── webhook/            # Webhook unificado
│   │   └── auth/
│   │       ├── magic-link/     # Gera magic link
│   │       └── signout/        # Logout
│   ├── planos/                 # Página de planos (pública)
│   └── sucesso/                # Confirmação pós-pagamento
├── lib/
│   ├── supabase.ts             # Clientes Supabase (browser/server/admin)
│   ├── auth.ts                 # Helpers de sessão e assinatura
│   ├── plans.ts                # Configuração dos planos
│   ├── email.ts                # Dispatcher de e-mail (Resend)
│   └── email-templates.ts      # 4 templates HTML
├── middleware.ts               # Proteção de rotas
└── supabase-schema.sql         # Schema completo do banco
```

## Setup rápido

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.local.example .env.local
# Preencha todos os valores em .env.local
```

### 3. Criar o banco no Supabase
- Acesse seu projeto em supabase.com
- Vá em SQL Editor
- Cole e execute o conteúdo de `supabase-schema.sql`

### 4. Criar produtos/preços
**Stripe:**
- Crie os 3 preços no dashboard do Stripe
- Cole os `price_id` em `.env.local` (STRIPE_PRICE_STARTER, etc.)

**Asaas:**
- Crie os produtos no painel Asaas
- Atualize os `productId` em `lib/plans.ts`

### 5. Configurar webhooks
**Stripe:**
```
Endpoint: https://seudominio.com/api/webhook
Eventos: checkout.session.completed, invoice.payment_succeeded,
         invoice.payment_failed, customer.subscription.deleted,
         customer.subscription.updated
```

**Asaas:**
```
Endpoint: https://seudominio.com/api/webhook
Eventos: PAYMENT_CONFIRMED, PAYMENT_RECEIVED, PAYMENT_REFUSED,
         PAYMENT_OVERDUE, SUBSCRIPTION_DELETED
```

### 6. Configurar Resend
- Crie conta em resend.com
- Verifique seu domínio de e-mail
- Copie a API key para `.env.local`

### 7. Rodar localmente
```bash
npm run dev
```

Para testar webhooks localmente use o Stripe CLI:
```bash
stripe listen --forward-to localhost:3000/api/webhook
```

## Fluxo do usuário

```
/planos → escolhe plano → checkout (Stripe/Asaas)
        → pagamento confirmado → webhook recebido
        → usuário criado no Supabase
        → e-mail de boas-vindas + magic link enviados
        → usuário clica no link → autenticado
        → /dashboard (área de membros)
```

## Variáveis de ambiente necessárias

Veja `.env.local.example` para a lista completa.

## Provider padrão

Para alternar entre Stripe e Asaas, defina no `.env.local`:
```
NEXT_PUBLIC_PAYMENT_PROVIDER=stripe  # ou asaas
```

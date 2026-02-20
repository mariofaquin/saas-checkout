export type PlanId = "starter" | "pro" | "enterprise";

export interface Plan {
  id:          PlanId;
  name:        string;
  description: string;
  price:       number;
  period:      string;
  color:       string;
  highlight:   boolean;
  features:    string[];
  stripe: {
    priceId: string;
  };
  asaas: {
    productId: string;
  };
}

export const PLANS: Plan[] = [
  {
    id:          "starter",
    name:        "Starter",
    description: "Ideal para quem está começando",
    price:       97,
    period:      "mês",
    color:       "#6EE7B7",
    highlight:   false,
    features: [
      "Até 3 projetos ativos",
      "5 GB de armazenamento",
      "Suporte por e-mail",
      "Relatórios básicos",
    ],
    stripe: { priceId: process.env.STRIPE_PRICE_STARTER ?? "price_XXXXX" },
    asaas:  { productId: "prod_XXXXX_starter" },
  },
  {
    id:          "pro",
    name:        "Pro",
    description: "Para equipes em crescimento",
    price:       197,
    period:      "mês",
    color:       "#818CF8",
    highlight:   true,
    features: [
      "Projetos ilimitados",
      "50 GB de armazenamento",
      "Suporte prioritário",
      "Relatórios avançados",
      "Acesso à API",
      "Webhooks",
    ],
    stripe: { priceId: process.env.STRIPE_PRICE_PRO ?? "price_XXXXX" },
    asaas:  { productId: "prod_XXXXX_pro" },
  },
  {
    id:          "enterprise",
    name:        "Enterprise",
    description: "Para grandes operações",
    price:       497,
    period:      "mês",
    color:       "#F59E0B",
    highlight:   false,
    features: [
      "Tudo do Pro",
      "500 GB de armazenamento",
      "SLA garantido 99,9%",
      "Gerente de conta dedicado",
      "Onboarding personalizado",
      "SSO & SAML",
    ],
    stripe: { priceId: process.env.STRIPE_PRICE_ENTERPRISE ?? "price_XXXXX" },
    asaas:  { productId: "prod_XXXXX_enterprise" },
  },
];

export const PAYMENT_PROVIDER =
  (process.env.NEXT_PUBLIC_PAYMENT_PROVIDER as "stripe" | "asaas") ?? "stripe";

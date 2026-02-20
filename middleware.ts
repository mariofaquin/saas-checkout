import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

const PROTECTED            = ["/dashboard", "/settings", "/billing"];
const SUBSCRIPTION_REQUIRED = ["/dashboard"];

export async function middleware(req: NextRequest) {
  const res  = NextResponse.next();
  const path = req.nextUrl.pathname;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get:    (name)             => req.cookies.get(name)?.value,
        set:    (name, value, opt) => res.cookies.set({ name, value, ...opt }),
        remove: (name, opt)        => res.cookies.set({ name, value: "", ...opt }),
      },
    }
  );

  const { data: { session } } = await supabase.auth.getSession();

  // Rota protegida sem sessão → login
  const isProtected = PROTECTED.some((r) => path.startsWith(r));
  if (isProtected && !session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  // Rota que exige assinatura ativa
  const needsSub = SUBSCRIPTION_REQUIRED.some((r) => path.startsWith(r));
  if (needsSub && session) {
    const { data: sub } = await supabase
      .from("active_subscriptions")
      .select("id")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (!sub) {
      return NextResponse.redirect(
        new URL("/planos?reason=no_subscription", req.url)
      );
    }
  }

  // Já logado tentando acessar /login
  if (path === "/login" && session) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  return res;
}

export const config = {
  matcher: ["/dashboard/:path*", "/settings/:path*", "/billing/:path*", "/login"],
};

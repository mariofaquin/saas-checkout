import { redirect } from "next/navigation";
import { createSupabaseServer } from "./supabase";

export async function requireAuth() {
  const supabase = createSupabaseServer();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");
  return session;
}

export async function getActiveSubscription(userId: string) {
  const supabase = createSupabaseServer();
  const { data } = await supabase
    .from("active_subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

export async function requireActiveSubscription() {
  const session = await requireAuth();
  const sub = await getActiveSubscription(session.user.id);
  if (!sub) redirect("/planos?reason=no_subscription");
  return { session, sub };
}

import { createSupabaseServer } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = createSupabaseServer();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_URL));
}

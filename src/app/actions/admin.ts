"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") redirect("/dashboard");
  return { supabase, user };
}

export async function verifyVendor(formData: FormData) {
  const { supabase } = await requireAdmin();
  const vendor_id = formData.get("vendor_id") as string;
  const is_verified = formData.get("is_verified") === "true";

  await supabase
    .from("vendors")
    .update({ is_verified })
    .eq("id", vendor_id);

  revalidatePath("/admin/vendors");
}

export async function resolveDispute(formData: FormData) {
  const { supabase, user } = await requireAdmin();
  const dispute_id = formData.get("dispute_id") as string;
  const resolution = formData.get("resolution") as string;
  const resolution_note = formData.get("resolution_note") as string;

  await supabase
    .from("disputes")
    .update({
      status: "resolved",
      resolution,
      resolution_note,
      admin_id: user.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", dispute_id);

  revalidatePath("/admin/disputes");
}

export async function getAdminMetrics() {
  const { supabase } = await requireAdmin();

  const [
    { count: totalOrders },
    { count: openRequests },
    { count: openDisputes },
    { count: pendingVendors },
    { data: recentOrders },
  ] = await Promise.all([
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("requests").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("disputes").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("vendors").select("*", { count: "exact", head: true }).eq("is_verified", false),
    supabase.from("orders").select("total_amount").order("created_at", { ascending: false }).limit(100),
  ]);

  const gmv = recentOrders?.reduce((s, o) => s + (o.total_amount || 0), 0) || 0;

  return { totalOrders, openRequests, openDisputes, pendingVendors, gmv };
}

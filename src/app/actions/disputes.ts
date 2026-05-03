"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createNotification } from "./notifications";

export async function openDispute(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const order_id = formData.get("order_id") as string;
  const reason = formData.get("reason") as string;
  const description = formData.get("description") as string;

  // Siparişin bu kullanıcıya ait olduğunu doğrula
  const { data: order } = await supabase
    .from("orders")
    .select("customer_id, vendor_id, vendors(profile_id)")
    .eq("id", order_id)
    .single();

  if (!order) throw new Error("Sipariş bulunamadı.");

  const isCustomer = user.id === order.customer_id;
  const isVendor = user.id === (order.vendors as any)?.profile_id;

  if (!isCustomer && !isVendor) {
    throw new Error("Bu işlemi yapmaya yetkiniz yok.");
  }

  // Zaten açık bir dispute var mı kontrol et
  const { data: existingDispute } = await supabase
    .from("disputes")
    .select("id")
    .eq("order_id", order_id)
    .eq("status", "open")
    .single();

  if (existingDispute) {
    throw new Error("Bu sipariş için zaten açık bir anlaşmazlık kaydı mevcut.");
  }

  // Dispute oluştur
  const { error } = await supabase.from("disputes").insert({
    order_id,
    opened_by: user.id,
    reason,
    description: description || null,
    status: "open",
  });

  if (error) {
    console.error("Dispute oluşturma hatası:", error);
    throw new Error("Anlaşmazlık kaydedilemedi: " + error.message);
  }

  // Karşı tarafa bildirim gönder
  const otherUserId = isCustomer
    ? (order.vendors as any)?.profile_id
    : order.customer_id;

  if (otherUserId) {
    await createNotification({
      user_id: otherUserId,
      type: "dispute_opened",
      title: "Bir Anlaşmazlık Açıldı",
      body: `Sipariş hakkında bir anlaşmazlık bildirimi oluşturuldu: ${reason}`,
      link: `/dashboard/orders/${order_id}`,
    });
  }

  revalidatePath(`/dashboard/orders/${order_id}`);
  redirect(`/dashboard/orders/${order_id}`);
}

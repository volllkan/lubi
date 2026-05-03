"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createNotification } from "./notifications";

export async function acceptBid(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const bid_id = formData.get("bid_id") as string;
  const request_id = formData.get("request_id") as string;

  // Get bid details to create order
  const { data: bid, error: bidError } = await supabase
    .from("bids")
    .select("vendor_id, price")
    .eq("id", bid_id)
    .single();

  if (bidError || !bid) {
    throw new Error("Teklif bulunamadı.");
  }

  // Insert Order
  const { error: orderError } = await supabase.from("orders").insert({
    request_id,
    bid_id,
    customer_id: user.id,
    vendor_id: bid.vendor_id,
    total_amount: bid.price,
    escrow_status: 'held',
    production_status: 'pending'
  });

  if (orderError) throw new Error(orderError.message);

  // Update Request Status
  await supabase.from("requests").update({ status: 'awarded' }).eq("id", request_id);
  
  // Update Bid Status
  await supabase.from("bids").update({ status: 'accepted' }).eq("id", bid_id);

  // Satıcıya "teklif kabul edildi" bildirimi gönder
  const { data: vendorProfile } = await supabase
    .from("vendors")
    .select("profile_id")
    .eq("id", bid.vendor_id)
    .single();

  if (vendorProfile?.profile_id) {
    await createNotification({
      user_id: vendorProfile.profile_id,
      type: "bid_accepted",
      title: "Teklifiniz Kabul Edildi! 🎉",
      body: "Müşteri teklifinizi onayladı. Sipariş oluşturuldu.",
      link: `/dashboard/vendor`,
    });
  }

  revalidatePath(`/requests/${request_id}`);
  revalidatePath(`/dashboard/customer`);
  redirect(`/dashboard/customer`);
}

export async function updateOrderStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const order_id = formData.get("order_id") as string;
  const status = formData.get("status") as string;
  const note = formData.get("note") as string;
  const media_url = formData.get("media_url") as string;

  console.log("[updateOrderStatus] Başlıyor:", { order_id, status, user_id: user.id });

  // 1. Satıcının kendi vendor kaydını çek
  const { data: myVendor, error: vendorErr } = await supabase
    .from("vendors")
    .select("id")
    .eq("profile_id", user.id)
    .single();

  console.log("[updateOrderStatus] Vendor:", myVendor, "Hata:", vendorErr);

  if (!myVendor) throw new Error(`Satıcı profili bulunamadı. (${vendorErr?.message || 'kayıt yok'})`);

  // 2. Siparişin bu satıcıya ait olduğunu doğrula
  const { data: order, error: orderErr } = await supabase
    .from("orders")
    .select("vendor_id, customer_id")
    .eq("id", order_id)
    .single();

  console.log("[updateOrderStatus] Order:", order, "Hata:", orderErr);

  if (!order) throw new Error(`Sipariş bulunamadı. (${orderErr?.message})`);
  if (order.vendor_id !== myVendor.id) throw new Error(`Yetki yok. Order.vendor_id=${order.vendor_id}, myVendor.id=${myVendor.id}`);

  // 3. order_updates tablosuna kaydet
  const { error: updateError } = await supabase.from("order_updates").insert({
    order_id,
    status,
    note: note || null,
    media_url: media_url || null,
  });

  console.log("[updateOrderStatus] Insert hatası:", updateError);

  if (updateError) {
    throw new Error(`Durum güncellenemedi: ${updateError.message} (code: ${updateError.code})`);
  }

  // 4. Ana sipariş kaydını güncelle
  await supabase.from("orders").update({ production_status: status }).eq("id", order_id);

  // 5. Müşteriye bildirim gönder
  const statusLabels: Record<string, string> = {
    not_started: "Üretimine Hazırlanıyor",
    cutting: "Kesim Aşamasında",
    painting: "Boya/Cila Aşamasında",
    shipped: "Kargoya Verildi",
    delivered: "Teslim Edildi",
  };

  if (order.customer_id) {
    await createNotification({
      user_id: order.customer_id,
      type: "order_status_update",
      title: "Sipariş Güncellendi",
      body: `Siparişiniz artık "${statusLabels[status] || status}" aşamasında.`,
      link: `/dashboard/orders/${order_id}`,
    });
  }

  revalidatePath(`/dashboard/orders/${order_id}`);
}

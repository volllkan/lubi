"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { createNotification } from "./notifications";

export async function createReview(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Giriş yapmanız gerekiyor.");

  const order_id = formData.get("order_id") as string;
  const rating = Number(formData.get("rating"));
  const title = formData.get("title") as string;
  const body = formData.get("body") as string;
  const quality_score = Number(formData.get("quality_score")) || null;
  const delivery_score = Number(formData.get("delivery_score")) || null;
  const communication_score = Number(formData.get("communication_score")) || null;

  // Siparişin müşteriye ait olduğunu ve teslim edildiğini doğrula
  const { data: order } = await supabase
    .from("orders")
    .select("customer_id, vendor_id, production_status")
    .eq("id", order_id)
    .single();

  if (!order) throw new Error("Sipariş bulunamadı.");
  if (order.customer_id !== user.id) throw new Error("Bu sipariş size ait değil.");
  if (order.production_status !== "delivered") {
    throw new Error("Yalnızca teslim edilen siparişler için yorum yazılabilir.");
  }

  // Mevcut yorum var mı kontrol et
  const { data: existingReview } = await supabase
    .from("reviews")
    .select("id")
    .eq("order_id", order_id)
    .single();

  if (existingReview) throw new Error("Bu sipariş için zaten bir yorum yazdınız.");

  // Yorumu kaydet
  const { error } = await supabase.from("reviews").insert({
    order_id,
    reviewer_id: user.id,
    customer_id: user.id,   // eski tablo şeması için
    vendor_id: order.vendor_id,
    rating,
    title: title || null,
    body: body || null,
    quality_score: quality_score || null,
    delivery_score: delivery_score || null,
    communication_score: communication_score || null,
    is_visible: true,
  });

  if (error) {
    console.error("Yorum oluşturma hatası:", error);
    throw new Error("Yorum kaydedilemedi: " + error.message);
  }

  // Satıcıya bildirim gönder
  const { data: vendorData } = await supabase
    .from("vendors")
    .select("profile_id")
    .eq("id", order.vendor_id)
    .single();

  if (vendorData?.profile_id) {
    await createNotification({
      user_id: vendorData.profile_id,
      type: "review_received",
      title: "Yeni Değerlendirme!",
      body: `${rating} yıldızlı bir değerlendirme aldınız.`,
      link: `/dashboard/vendor`,
    });
  }

  revalidatePath(`/dashboard/orders/${order_id}`);
}

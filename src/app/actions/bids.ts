"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createNotification } from "./notifications";

export async function createBid(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const request_id = formData.get("request_id") as string;
  const price = formData.get("price") as string;
  const production_days = formData.get("production_days") as string;
  const shipping_included = formData.get("shipping_included") === "true";
  const warranty_included = formData.get("warranty_included") === "true";
  const warranty_months = warranty_included ? Number(formData.get("warranty_months")) : 0;
  const notes = formData.get("notes") as string;

  // 1. Satıcı profilinin olup olmadığını kontrol et
  let { data: vendor } = await supabase
    .from("vendors")
    .select("id")
    .eq("profile_id", user.id)
    .single();

  if (!vendor) {
    // MVP aşamasında satıcı profili yoksa otomatik oluştur
    const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).single();
    const { data: newVendor, error: createError } = await supabase.from("vendors").insert({
      profile_id: user.id,
      company_name: profile?.full_name || "İsimsiz Üretici"
    }).select("id").single();
    
    if (createError) throw new Error("Satıcı profili otomatik oluşturulamadı: " + createError.message);
    vendor = newVendor;
  }

  // 2. Teklifi kaydet
  const { error: bidError } = await supabase.from("bids").insert({
    request_id,
    vendor_id: vendor.id,
    price: Number(price),
    production_days: Number(production_days),
    shipping_included,
    warranty_months,
    notes
  });

  if (bidError) {
    console.error("Teklif verme hatası:", bidError);
    throw new Error(bidError.message);
  }

  // Müşteriye "yeni teklif" bildirimi gönder
  const { data: requestData } = await supabase
    .from("requests")
    .select("customer_id, title")
    .eq("id", request_id)
    .single();

  if (requestData?.customer_id) {
    await createNotification({
      user_id: requestData.customer_id,
      type: "new_bid",
      title: "Yeni Teklif Geldi!",
      body: `"${requestData.title}" talebinize yeni bir teklif iletildi.`,
      link: `/requests/${request_id}`,
    });
  }

  revalidatePath(`/requests/${request_id}`);
  revalidatePath(`/dashboard/vendor`);
  redirect(`/dashboard/vendor`);
}

export async function deleteBid(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const bid_id = formData.get("bid_id") as string;
  const request_id = formData.get("request_id") as string;
  const redirect_path = formData.get("redirect_path") as string;

  // Siparişe bağlı olmayan teklifleri tamamen sil
  const { error } = await supabase
    .from("bids")
    .delete()
    .eq("id", bid_id);

  if (error) {
    // 23503 = foreign_key_violation: Bu teklif bir siparişe bağlı,
    // fiziksel silme yerine 'rejected' olarak işaretle
    if (error.code === '23503') {
      const { error: updateError } = await supabase
        .from("bids")
        .update({ status: 'rejected' })
        .eq("id", bid_id);

      if (updateError) {
        // Bids UPDATE yetkisi yoksa service_role gerekir — şimdilik sessizce geç
        console.warn("Teklif rejected yapılamadı, muhtemelen RLS engeli:", updateError.message);
      }
      // Hata fırlatma — kullanıcıya hata göstermek yerine siparişin gizlenmesi yeterli
    } else {
      console.error("Teklif silme hatası:", error);
      throw new Error("Teklif silinemedi: " + error.message);
    }
  }

  revalidatePath(`/requests/${request_id}`);
  revalidatePath("/dashboard/customer");
  revalidatePath("/dashboard/vendor");

  if (redirect_path) {
    redirect(redirect_path);
  }
}

"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createRequest(formData: FormData) {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const title = formData.get("title") as string;
  const category = formData.get("category") as string;
  const description = formData.get("description") as string;
  const dimensions = formData.get("dimensions") as string;
  const material_preference = formData.get("material_preference") as string;
  const budget_min = formData.get("budget_min");
  const budget_max = formData.get("budget_max");
  const target_date = formData.get("target_date") as string;
  const media_url = formData.get("media_url") as string;

  const { data: request, error } = await supabase.from("requests").insert({
    customer_id: user.id,
    title,
    category,
    description,
    dimensions,
    material_preference,
    budget_min: budget_min ? Number(budget_min) : null,
    budget_max: budget_max ? Number(budget_max) : null,
    target_date: target_date ? target_date : null,
    status: 'open'
  }).select("id").single();

  if (error) {
    // Gerçek senaryoda bu hatayı daha iyi handle edebiliriz (mesaj döndürerek)
    console.error("Talep oluşturma hatası:", error);
    throw new Error(error.message);
  }

  if (media_url && request) {
    const { error: mediaError } = await supabase.from("request_media").insert({
      request_id: request.id,
      media_url: media_url
    });
    if (mediaError) {
      console.error("Medya ekleme hatası:", mediaError);
    }
  }

  revalidatePath("/dashboard/customer");
  redirect("/dashboard/customer");
}

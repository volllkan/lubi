"use server";
import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateVendorProfile(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const company_name = formData.get("company_name") as string;
  const city = formData.get("city") as string;
  const address = formData.get("address") as string;
  const tax_no = formData.get("tax_no") as string;
  const bio = formData.get("bio") as string;

  // 1. Kullanıcı gerçekten profiles tablosunda var mı? (Trigger çalışmamış olabilir)
  const { data: profileCheck, error: pError } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!profileCheck) {
    console.error("KRİTİK HATA: Kullanıcı profiles tablosunda bulunamadı!", user.id, pError);
    // Trigger çalışmadıysa manuel olarak profile ekleyelim
    await supabase.from("profiles").insert({
      id: user.id,
      email: user.email,
      full_name: "Test Kullanıcısı"
    });
    console.log("Kullanıcı manuel olarak profiles tablosuna eklendi.");
  }

  // Satıcı kaydı var mı diye GÜVENLİ BİR ŞEKİLDE kontrol et
  const { data: existingVendor, error: checkError } = await supabase
    .from("vendors")
    .select("id")
    .eq("profile_id", user.id)
    .maybeSingle();

  if (checkError) {
    console.error("Check Error:", checkError);
  }

  if (existingVendor) {
    // Varsa SADECE güncellenecek alanları gönder
    const { error: updateError } = await supabase.from("vendors").update({
      company_name,
      city,
      address,
      tax_no,
      bio
    }).eq("profile_id", user.id);
    
    if (updateError) {
      console.error("Update Error:", updateError);
      throw new Error("Güncelleme hatası: " + updateError.message);
    }
  } else {
    // Yoksa INSERT işlemi yap
    console.log("INSERT YAPILIYOR... User ID:", user.id, "Company:", company_name);
    
    // Array syntax kullanarak ve opsiyonel alanları temizleyerek gönderelim
    const payload = {
      profile_id: user.id,
      company_name: company_name || "İsimsiz Şirket",
      city: city || null,
      address: address || null,
      tax_no: tax_no || null,
      bio: bio || null
    };

    const { error: insertError } = await supabase.from("vendors").insert([payload]);
    
    if (insertError) {
      console.error("Insert Error TAM DETAY:", JSON.stringify(insertError, null, 2));
      throw new Error(`Kayıt oluşturma hatası: ${insertError.message} (Lütfen sistem yöneticisine bildirin)`);
    }
  }

  revalidatePath("/dashboard/vendor/profile");
  revalidatePath("/vendors");
  redirect("/dashboard/vendor");
}

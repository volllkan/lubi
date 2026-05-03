import { createClient } from "@/utils/supabase/server";
import { updateVendorProfile } from "@/app/actions/vendors";
import { Save, UserCircle } from "lucide-react";

export default async function VendorProfileEditor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: vendor } = await supabase.from("vendors").select("*").eq("profile_id", user?.id).single();

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
         <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
           <UserCircle className="w-6 h-6 text-primary" /> Profil Ayarları
         </h1>
         <p className="text-gray-400">Üreticiler sayfasında ve halka açık vitrininizde (Armut tarzı) müşterilerin göreceği şirket bilgilerinizi buradan güncelleyebilirsiniz.</p>
      </div>

      <div className="glass p-8 rounded-2xl">
         <form action={updateVendorProfile} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Şirket / Atölye Adı</label>
              <input type="text" name="company_name" defaultValue={vendor?.company_name} required className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white outline-none focus:ring-2 focus:ring-primary/50" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Şehir</label>
                <input type="text" name="city" defaultValue={vendor?.city} placeholder="Örn: İstanbul" className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Vergi Numarası / TCKN</label>
                <input type="text" name="tax_no" defaultValue={vendor?.tax_no} placeholder="Sistemsel onay için gereklidir" className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Açık Adres (Opsiyonel)</label>
              <input type="text" name="address" defaultValue={vendor?.address} placeholder="Müşterilerin atölyenizi ziyaret edebilmesi için" className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white outline-none focus:ring-2 focus:ring-primary/50" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Hakkımızda (Biyografi)</label>
              <textarea name="bio" rows={5} defaultValue={vendor?.bio} className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white outline-none resize-none focus:ring-2 focus:ring-primary/50" placeholder="Kaç yıldır bu işi yapıyorsunuz? Uzmanlık alanlarınız (Mutfak, Masa vs.) neler? Malzeme kalitenizden bahsedin..."></textarea>
            </div>

            <div className="pt-4 border-t border-border/50">
               <button type="submit" className="bg-primary text-primary-foreground font-bold px-8 py-3 rounded-xl flex items-center gap-2 hover:brightness-110 transition-colors w-full md:w-auto justify-center">
                  <Save className="w-5 h-5" /> Değişiklikleri Kaydet
               </button>
            </div>
         </form>
      </div>
    </div>
  )
}

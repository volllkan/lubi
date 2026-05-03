import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import { Star, MapPin, CheckCircle, Search } from "lucide-react";

export default async function VendorsPage() {
  const supabase = await createClient();
  const { data: vendors } = await supabase.from("vendors").select("*").order("rating", { ascending: false });

  return (
    <div className="min-h-screen bg-background pt-32 pb-20">
      <div className="container mx-auto px-6 md:px-12">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">Onaylı Üreticiler</h1>
        <p className="text-gray-400 max-w-2xl mb-12 text-lg">
          Lumina'nın titiz süreçlerinden geçmiş, müşteri memnuniyeti yüksek üreticilerimizi inceleyebilir ve direkt olarak onlardan fiyat alabilirsiniz.
        </p>

        <div className="mb-10 relative max-w-2xl">
           <Search className="w-5 h-5 absolute left-4 top-4 text-gray-500" />
           <input 
             type="text" 
             placeholder="Şehir, atölye adı veya uzmanlık arayın..." 
             className="w-full bg-black/40 border border-border rounded-xl py-4 pl-12 pr-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
           />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors?.map(vendor => (
             <Link href={`/vendors/${vendor.id}`} key={vendor.id} className="glass p-6 rounded-2xl hover:border-primary/50 transition-colors group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-14 h-14 bg-primary/20 rounded-full flex items-center justify-center text-primary font-bold text-2xl shadow-inner">
                    {vendor.company_name.charAt(0)}
                  </div>
                  {vendor.is_verified && (
                    <span className="bg-green-500/10 text-green-500 px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1">
                      <CheckCircle className="w-3 h-3"/> Onaylı Atölye
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-primary transition-colors">{vendor.company_name}</h3>
                <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4"/> {vendor.city || 'Türkiye Geneli'}</span>
                  <span className="flex items-center gap-1 text-yellow-500"><Star className="w-4 h-4 fill-yellow-500"/> {vendor.rating > 0 ? vendor.rating : '5.0'}</span>
                </div>
                <p className="text-sm text-gray-400 line-clamp-2">{vendor.bio || 'Bu üretici henüz biyografi eklememiş.'}</p>
             </Link>
          ))}
          
          {vendors?.length === 0 && (
            <div className="col-span-full py-20 text-center text-gray-500">
              Sistemde henüz listelenecek onaylı satıcı bulunmuyor.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

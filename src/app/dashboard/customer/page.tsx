import { createClient } from "@/utils/supabase/server";
import { PlusCircle, Clock } from "lucide-react";
import Link from "next/link";

export default async function CustomerDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch active requests for the logged in customer
  const { data: requests, error } = await supabase
    .from("requests")
    .select("*")
    .eq("customer_id", user?.id)
    .order("created_at", { ascending: false });

  const activeCount = requests?.length || 0;

  // Fetch active orders for customer
  const { data: orders } = await supabase
    .from("orders")
    .select("*, vendors(company_name), requests(title)")
    .eq("customer_id", user?.id)
    .order("created_at", { ascending: false });

  const orderCount = orders?.length || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass p-6 rounded-2xl border-l-4 border-l-primary">
          <h3 className="text-gray-400 mb-2 font-medium">Aktif Taleplerim</h3>
          <p className="text-4xl font-bold text-white">{activeCount}</p>
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-gray-400 mb-2 font-medium">Gelen Teklifler</h3>
          <p className="text-4xl font-bold text-white">0</p>
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-gray-400 mb-2 font-medium">Üretimdeki Siparişler</h3>
          <p className="text-4xl font-bold text-white">{orderCount}</p>
        </div>
      </div>

      {activeCount === 0 ? (
        <div className="glass p-8 rounded-2xl text-center">
          <h2 className="text-xl font-semibold text-white mb-3">Henüz bir talebiniz yok</h2>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            Özel yapım mobilya, mutfak veya ofis projeniz için ilk talebinizi oluşturun ve onaylı üreticilerimizden teklifler alın.
          </p>
          <Link href="/requests/new" className="bg-white text-black hover:bg-gray-200 font-semibold py-3 px-6 rounded-full transition-transform active:scale-95 inline-block">
            Yeni Talep Oluştur
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-semibold text-white">Son Talepleriniz</h2>
             <Link href="/requests/new" className="flex items-center gap-2 text-primary hover:text-white transition-colors text-sm font-medium">
                <PlusCircle className="w-4 h-4" /> Yeni Talep
             </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests?.map((req) => (
              <Link href={`/requests/${req.id}`} key={req.id} className="glass p-5 rounded-xl border border-border/50 hover:border-primary/50 transition-colors cursor-pointer group block">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-semibold bg-primary/20 text-primary px-3 py-1 rounded-full">
                    {req.category}
                  </span>
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(req.created_at).toLocaleDateString('tr-TR')}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-white mb-2 truncate group-hover:text-primary transition-colors">{req.title}</h3>
                <p className="text-sm text-gray-400 line-clamp-2 mb-4">{req.description}</p>
                <div className="flex items-center justify-between border-t border-border/50 pt-3">
                    <span className="text-xs text-gray-500">Bütçe: {req.budget_max ? `₺${req.budget_max}` : 'Belirtilmedi'}</span>
                    <span className="text-xs font-medium text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded">Teklif Bekleniyor</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {orderCount > 0 && (
        <div className="space-y-4 mt-8 pt-8 border-t border-border/50">
          <h2 className="text-xl font-semibold text-white mb-4">Siparişlerim ve Üretim Takibi</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders?.map((order) => (
              <div key={order.id} className="glass border border-primary/30 p-5 rounded-xl transition-colors">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-bold bg-green-500/20 text-green-400 px-3 py-1 rounded-full uppercase tracking-wider">
                    {order.production_status === 'pending' ? 'Sipariş Onaylandı' : 'Üretimde'}
                  </span>
                  <span className="text-xl font-bold text-white">₺{order.total_amount}</span>
                </div>
                <h3 className="font-bold text-lg text-white mb-1 truncate">{order.requests?.title}</h3>
                <p className="text-sm text-gray-400 mb-4">Üretici: <span className="text-white">{order.vendors?.company_name}</span></p>
                <div className="bg-black/30 rounded-lg p-3">
                   <p className="text-xs text-gray-500 mb-2">Escrow (Güvenli Ödeme) Durumu:</p>
                   <div className="flex items-center gap-2">
                     <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                     <span className="text-sm text-primary font-medium">Tutar Havuzda Güvende</span>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

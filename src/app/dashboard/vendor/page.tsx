import { createClient } from "@/utils/supabase/server";
import { AlertCircle, ArrowRight, Clock, User } from "lucide-react";
import Link from "next/link";

export default async function VendorDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Check if vendor profile exists
  let { data: vendorProfile } = await supabase
    .from("vendors")
    .select("is_verified")
    .eq("profile_id", user?.id)
    .single();

  // Fetch all open requests from the marketplace
  const { data: openRequests } = await supabase
    .from("requests")
    .select("*, profiles(full_name)")
    .eq("status", "open")
    .order("created_at", { ascending: false });

  // Fetch bids given by this vendor
  // To do this properly, we first need their vendor_id. Since MVP auto-assigns, we just fetch bids by profile_id through joined vendors table.
  const { data: myVendor } = await supabase.from("vendors").select("id").eq("profile_id", user?.id).single();
  const myVendorId = myVendor?.id || '00000000-0000-0000-0000-000000000000';

  const { data: myBids } = await supabase
    .from("bids")
    .select("request_id")
    .eq("vendor_id", myVendorId);

  const bidRequestIds = myBids?.map(b => b.request_id) || [];

  // Fetch active orders for vendor
  const { data: orders } = await supabase
    .from("orders")
    .select("*, profiles(full_name), requests(title)")
    .eq("vendor_id", myVendorId)
    .order("created_at", { ascending: false });

  const orderCount = orders?.length || 0;

  return (
    <div className="space-y-6">
      {/* Verification Warning */}
      {!vendorProfile?.is_verified && (
        <div className="bg-primary/10 border border-primary/20 p-6 rounded-2xl flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-primary shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Profiliniz Tamamlanmadı</h2>
            <p className="text-gray-300 text-sm mb-4">
              Müşterilerin güvenini kazanmak için lütfen vergi levhası ve atölye bilgilerinizi sisteme yükleyerek satıcı profilinizi onaylatın. (MVP aşamasında teklif vermenize engel değildir).
            </p>
            <button className="bg-primary text-primary-foreground px-5 py-2 rounded-lg font-medium text-sm transition-transform active:scale-95">
              Profili Tamamla
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass p-6 rounded-2xl border-l-4 border-l-primary">
          <h3 className="text-gray-400 mb-2 font-medium">Açık İş Fırsatları</h3>
          <p className="text-4xl font-bold text-white">{openRequests?.length || 0}</p>
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="text-gray-400 mb-2 font-medium">Verdiğim Teklifler</h3>
          <p className="text-4xl font-bold text-white">{myBids?.length || 0}</p>
        </div>
        <div className="glass p-6 rounded-2xl border-l-4 border-l-green-500">
          <h3 className="text-gray-400 mb-2 font-medium">Kazanılan İşler</h3>
          <p className="text-4xl font-bold text-white">{orderCount}</p>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-xl font-semibold text-white mb-4">Pazar Yeri - Güncel Talepler</h2>
        
        {openRequests?.length === 0 ? (
          <div className="glass p-8 rounded-2xl text-center text-gray-400">
            Şu an sistemde açık bir iş talebi bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openRequests?.map((req) => {
              const hasBid = bidRequestIds.includes(req.id);
              
              return (
                <div key={req.id} className="glass p-6 rounded-xl border border-border/50 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-semibold bg-primary/20 text-primary px-3 py-1 rounded-full">
                      {req.category}
                    </span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(req.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  
                  <h3 className="font-bold text-lg text-white mb-2">{req.title}</h3>
                  <p className="text-sm text-gray-400 line-clamp-2 mb-4 flex-1">{req.description}</p>
                  
                  <div className="flex items-center gap-2 mb-4 text-xs text-gray-400">
                    <User className="w-3 h-3" />
                    <span>Müşteri: {(req.profiles as any)?.full_name || 'Gizli'}</span>
                  </div>
                  
                  <div className="border-t border-border/50 pt-4 flex items-center justify-between mt-auto">
                    <div>
                      <p className="text-xs text-gray-500">Müşteri Bütçesi</p>
                      <p className="font-semibold text-white">₺{req.budget_min || 0} - ₺{req.budget_max || 'Limitsiz'}</p>
                    </div>
                    
                    {hasBid ? (
                      <span className="text-sm font-medium text-green-500 bg-green-500/10 px-3 py-1.5 rounded-lg flex items-center gap-1">
                        Teklif Verdiniz
                      </span>
                    ) : (
                      <Link 
                        href={`/requests/${req.id}`} 
                        className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-1"
                      >
                        İncele & Teklif Ver
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {orderCount > 0 && (
        <div className="mt-8 pt-8 border-t border-border/50">
          <h2 className="text-xl font-semibold text-white mb-4">Üretimdeki Siparişlerim</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {orders?.map((order) => (
              <div key={order.id} className="glass border border-green-500/30 p-6 rounded-xl transition-colors">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-bold bg-green-500/20 text-green-400 px-3 py-1 rounded-full uppercase tracking-wider">
                    {order.production_status === 'pending' ? 'Yeni Sipariş' : 'Üretimde'}
                  </span>
                  <span className="text-xl font-bold text-green-400">₺{order.total_amount}</span>
                </div>
                <h3 className="font-bold text-lg text-white mb-1 truncate">{order.requests?.title}</h3>
                <p className="text-sm text-gray-400 mb-4">Müşteri: <span className="text-white">{order.profiles?.full_name}</span></p>
                <div className="flex gap-2">
                   <Link href={`/dashboard/orders/${order.id}`} className="flex-1 bg-white text-black text-sm font-semibold py-2 rounded-lg hover:bg-gray-200 flex items-center justify-center">
                     Durumu Güncelle
                   </Link>
                   <Link href={`/requests/${order.request_id}/chat`} className="flex-1 border border-border text-white text-sm font-medium py-2 rounded-lg hover:bg-white/5 flex justify-center items-center">
                     Mesaj At
                   </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

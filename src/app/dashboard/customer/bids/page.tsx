import { createClient } from "@/utils/supabase/server";
import { Clock, ShieldCheck, Truck, Trash2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { deleteBid } from "@/app/actions/bids";
import { acceptBid } from "@/app/actions/orders";

export default async function CustomerBidsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch all requests of the customer, and then bids for those requests
  const { data: requests } = await supabase
    .from("requests")
    .select("id, title")
    .eq("customer_id", user?.id);

  const requestIds = requests?.map(r => r.id) || [];

  let bids: any[] = [];
  if (requestIds.length > 0) {
    const { data } = await supabase
      .from("bids")
      .select("*, vendors(company_name), requests(title)")
      .in("request_id", requestIds)
      .order("created_at", { ascending: false });
    bids = data || [];
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white mb-6">Gelen Teklifler</h1>

      {bids.length === 0 ? (
        <div className="glass p-8 rounded-2xl text-center">
          <h2 className="text-xl font-semibold text-white mb-3">Henüz bir teklif almadınız</h2>
          <p className="text-gray-400 mb-6">Açık taleplerinize üreticilerden teklif geldiğinde burada görebileceksiniz.</p>
          <Link href="/requests/new" className="bg-primary text-primary-foreground font-semibold py-3 px-6 rounded-lg transition-transform active:scale-95 inline-block">
            Yeni Talep Oluştur
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {bids.map((bid) => (
            <div key={bid.id} className="glass p-6 rounded-xl border border-border/50 hover:border-primary/50 transition-colors flex flex-col h-full">
              <div className="flex justify-between items-start mb-3">
                <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-semibold truncate max-w-[200px]">
                  {bid.requests?.title}
                </div>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(bid.created_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
              
              <h3 className="font-bold text-xl text-white mb-1">{bid.vendors?.company_name}</h3>
              <div className="flex gap-2 text-xs text-gray-400 mb-4">
                {bid.shipping_included && <span className="flex items-center gap-1"><Truck className="w-3 h-3"/> Nakliye</span>}
                {bid.warranty_months > 0 && <span className="flex items-center gap-1 text-primary"><ShieldCheck className="w-3 h-3"/> {bid.warranty_months} Ay Garanti</span>}
              </div>

              <div className="flex items-end justify-between mb-6 flex-1">
                <p className="text-gray-300 text-sm italic border-l-2 border-primary/50 pl-3">"{bid.notes || 'Ek not bulunmuyor.'}"</p>
                <div className="text-right ml-4 shrink-0">
                  <p className="text-xs text-gray-500 mb-1">Teklif Edilen Tutar</p>
                  <p className="text-2xl font-bold text-green-400">₺{bid.price}</p>
                  <p className="text-xs text-gray-400 mt-1">{bid.production_days} Gün Üretim</p>
                </div>
              </div>

              <div className="flex gap-3 mt-auto border-t border-border/50 pt-4">
                {bid.status !== 'accepted' ? (
                  <>
                    <form action={acceptBid} className="flex-1">
                      <input type="hidden" name="bid_id" value={bid.id} />
                      <input type="hidden" name="request_id" value={bid.request_id} />
                      <button type="submit" className="w-full bg-white text-black py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors">Kabul Et</button>
                    </form>
                    
                    <Link href={`/requests/${bid.request_id}`} className="flex-1 border border-border text-white py-2.5 rounded-lg text-sm font-medium hover:bg-white/5 flex items-center justify-center transition-colors">
                      Talebe Git
                    </Link>

                    <form action={deleteBid}>
                      <input type="hidden" name="bid_id" value={bid.id} />
                      <input type="hidden" name="request_id" value={bid.request_id} />
                      <input type="hidden" name="redirect_path" value="/dashboard/customer/bids" />
                      <button type="submit" className="bg-destructive/20 text-destructive p-2.5 rounded-lg hover:bg-destructive/30 transition-colors" title="Teklifi Reddet / Sil">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href={`/requests/${bid.request_id}`} className="flex-1 border border-border text-white py-2.5 rounded-lg text-sm font-medium hover:bg-white/5 flex items-center justify-center transition-colors">
                      Talebe Git
                    </Link>
                    <span className="flex-1 flex items-center justify-center gap-2 bg-green-500/20 text-green-400 py-2.5 rounded-lg text-sm font-semibold">
                      Sipariş Oluştu
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { createClient } from "@/utils/supabase/server";
import { Clock, ShieldCheck, Truck, Trash2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { deleteBid } from "@/app/actions/bids";

export default async function VendorBidsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch the vendor profile first
  const { data: vendor } = await supabase
    .from("vendors")
    .select("id")
    .eq("profile_id", user?.id)
    .single();

  let bids: any[] = [];
  if (vendor?.id) {
    const { data } = await supabase
      .from("bids")
      .select("*, requests(title, status)")
      .eq("vendor_id", vendor.id)
      .order("created_at", { ascending: false });
    bids = data || [];
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white mb-6">Verdiğim Teklifler</h1>

      {bids.length === 0 ? (
        <div className="glass p-8 rounded-2xl text-center">
          <h2 className="text-xl font-semibold text-white mb-3">Henüz bir teklif vermediniz</h2>
          <p className="text-gray-400 mb-6">Pazar yerindeki taleplere teklif vererek iş almaya başlayabilirsiniz.</p>
          <Link href="/dashboard/vendor" className="bg-primary text-primary-foreground font-semibold py-3 px-6 rounded-lg transition-transform active:scale-95 inline-block">
            İş Fırsatlarını Gör
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {bids.map((bid) => (
            <div key={bid.id} className="glass p-6 rounded-xl border border-border/50 hover:border-primary/50 transition-colors flex flex-col h-full">
              <div className="flex justify-between items-start mb-3">
                <div className={`px-3 py-1 rounded-full text-xs font-semibold truncate max-w-[200px] ${
                  bid.requests?.status === 'open' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                }`}>
                  {bid.requests?.title} ({bid.requests?.status === 'open' ? 'Açık' : 'Kapalı'})
                </div>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(bid.created_at).toLocaleDateString('tr-TR')}
                </span>
              </div>
              
              <div className="flex items-end justify-between mb-6 flex-1 mt-4">
                <div>
                   <p className="text-gray-400 text-sm mb-2">Detaylar:</p>
                   <div className="flex flex-col gap-2 text-sm text-gray-300">
                     {bid.shipping_included && <span className="flex items-center gap-2"><Truck className="w-4 h-4 text-gray-500"/> Nakliye Dahil</span>}
                     {bid.warranty_months > 0 && <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary"/> {bid.warranty_months} Ay Garanti</span>}
                   </div>
                </div>
                <div className="text-right ml-4 shrink-0">
                  <p className="text-xs text-gray-500 mb-1">Verdiğiniz Teklif</p>
                  <p className="text-2xl font-bold text-white">₺{bid.price}</p>
                  <p className="text-xs text-gray-400 mt-1">{bid.production_days} Gün Üretim</p>
                </div>
              </div>

              <div className="flex gap-3 mt-auto border-t border-border/50 pt-4">
                <Link href={`/requests/${bid.request_id}`} className="flex-1 bg-white text-black py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2">
                  Talebi İncele <ArrowRight className="w-4 h-4" />
                </Link>

                {bid.status === 'accepted' ? (
                  <span className="flex items-center justify-center gap-1 bg-green-500/20 text-green-400 px-3 py-2.5 rounded-lg text-xs font-bold">
                    Kazanıldı ✔
                  </span>
                ) : (
                  <form action={deleteBid}>
                    <input type="hidden" name="bid_id" value={bid.id} />
                    <input type="hidden" name="request_id" value={bid.request_id} />
                    <input type="hidden" name="redirect_path" value="/dashboard/vendor/bids" />
                    <button type="submit" className="bg-destructive/20 text-destructive p-2.5 rounded-lg hover:bg-destructive/30 transition-colors" title="Teklifi Geri Çek / Sil">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

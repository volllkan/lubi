import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, FileText, Ruler, Shapes, Wallet, ShieldCheck, Truck, CheckCircle2, MessageSquare } from "lucide-react";
import Link from "next/link";
import { acceptBid } from "@/app/actions/orders";
import { deleteBid } from "@/app/actions/bids";
import BidForm from "./BidForm";

export default async function RequestDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-white p-6">
        <div className="glass p-8 rounded-2xl text-center max-w-md">
          <h2 className="text-xl font-bold mb-4">Giriş Yapmanız Gerekiyor</h2>
          <p className="text-gray-400 mb-6">Bu talebi görüntülemek için lütfen giriş yapın.</p>
          <Link href="/login" className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium">Giriş Yap</Link>
        </div>
      </div>
    );
  }

  // Fetch request
  // Fetch request and media
  const { data: req, error } = await supabase
    .from("requests")
    .select(`
      *,
      profiles(full_name),
      request_media(media_url)
    `)
    .eq("id", params.id)
    .single();

  if (error || !req) return notFound();

  const isCustomer = user.id === req.customer_id;
  const isVendor = user.user_metadata?.role === 'vendor';

  // If user is neither the owner nor a vendor, they shouldn't see it
  if (!isCustomer && !isVendor) {
    return notFound();
  }

  // Fetch bids if user is the customer
  let customerBids = [];
  if (isCustomer) {
    const { data } = await supabase
      .from("bids")
      .select("*, vendors(company_name, rating)")
      .eq("request_id", req.id)
      .order("price", { ascending: true });
    customerBids = data || [];
  }

  // Check if this vendor already placed a bid
  let hasBid = false;
  let myBid = null;
  if (isVendor) {
    const { data: myVendor } = await supabase.from("vendors").select("id").eq("profile_id", user.id).single();
    if (myVendor) {
       const { data: existingBid } = await supabase.from("bids").select("*").eq("request_id", req.id).eq("vendor_id", myVendor.id).single();
       if (existingBid) {
         hasBid = true;
         myBid = existingBid;
       }
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground pt-24 px-4 md:px-0 pb-20">
      <div className="container mx-auto max-w-5xl">
        <Link 
          href={isCustomer ? "/dashboard/customer" : "/dashboard/vendor"} 
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Panale Dön
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Request Details (Left) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass p-8 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-primary/20 text-primary px-3 py-1 rounded-full text-sm font-semibold">
                  {req.category}
                </span>
                <span className="text-gray-400 text-sm">
                  {new Date(req.created_at).toLocaleDateString('tr-TR')}
                </span>
                <span className={`text-sm px-3 py-1 rounded-full ml-auto ${req.status === 'open' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                  {req.status === 'open' ? 'Açık Talep' : 'Kapalı'}
                </span>
              </div>
              
              <h1 className="text-3xl font-bold text-white mb-6">{req.title}</h1>
              
              <div className="prose prose-invert max-w-none mb-8">
                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{req.description}</p>
              </div>

              {req.request_media && req.request_media.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-sm font-semibold text-gray-400 mb-4 uppercase tracking-wider">Referans Görseller</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {req.request_media.map((media: any, idx: number) => (
                      <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-border/50 group">
                        <img 
                          src={media.media_url} 
                          alt="Referans Görsel" 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <a href={media.media_url} target="_blank" rel="noopener noreferrer" className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-full backdrop-blur-sm">
                            Büyüt
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t border-border/50">
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs flex items-center gap-1"><Ruler className="w-3 h-3"/> Ölçüler</span>
                  <span className="text-white text-sm font-medium">{req.dimensions || 'Belirtilmedi'}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs flex items-center gap-1"><Shapes className="w-3 h-3"/> Malzeme</span>
                  <span className="text-white text-sm font-medium">{req.material_preference || 'Fark Etmez'}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs flex items-center gap-1"><Wallet className="w-3 h-3"/> Bütçe</span>
                  <span className="text-white text-sm font-medium">
                    {req.budget_max ? `₺${req.budget_min} - ₺${req.budget_max}` : 'Limit Yok'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 text-xs flex items-center gap-1"><Calendar className="w-3 h-3"/> İstenen Tarih</span>
                  <span className="text-white text-sm font-medium">
                    {req.target_date ? new Date(req.target_date).toLocaleDateString('tr-TR') : 'Esnek'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Area (Right) */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* VENDOR VIEW: Bid Form */}
            {isVendor && req.status === 'open' && !hasBid && (
              <div className="glass p-6 rounded-2xl sticky top-24">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Teklif Ver
                </h2>
                <BidForm requestId={req.id} />
              </div>
            )}

            {/* VENDOR VIEW: Already Bid */}
            {isVendor && hasBid && myBid && (
              <div className="glass border border-green-500/30 p-6 rounded-2xl sticky top-24 text-center">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-white mb-2">Teklifiniz İletildi</h2>
                <p className="text-gray-400 text-sm mb-6">Müşteri teklifinizi değerlendirip size dönüş yapacaktır.</p>
                <div className="bg-black/30 rounded-lg p-4 text-left space-y-2">
                   <div className="flex justify-between text-sm"><span className="text-gray-500">Tutar:</span> <span className="font-medium text-white">₺{myBid.price}</span></div>
                   <div className="flex justify-between text-sm"><span className="text-gray-500">Süre:</span> <span className="font-medium text-white">{myBid.production_days} Gün</span></div>
                   <div className="flex justify-between text-sm"><span className="text-gray-500">Nakliye:</span> <span className="font-medium text-white">{myBid.shipping_included ? 'Dahil' : 'Hariç'}</span></div>
                   {myBid.warranty_months > 0 && (
                     <div className="flex justify-between text-sm"><span className="text-gray-500">Garanti:</span> <span className="font-medium text-primary">{myBid.warranty_months} Ay</span></div>
                   )}
                </div>
                <div className="flex gap-2">
                  <Link href={`/requests/${req.id}/chat`} className="flex-1 flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-medium transition-colors">
                    <MessageSquare className="w-5 h-5" /> Mesaja Git
                  </Link>
                  <form action={deleteBid} className="shrink-0">
                    <input type="hidden" name="bid_id" value={myBid.id} />
                    <input type="hidden" name="request_id" value={req.id} />
                    <button type="submit" className="bg-destructive/20 text-destructive p-3 rounded-lg hover:bg-destructive/30 transition-colors h-full" title="Teklifi Geri Çek">
                       Geri Çek
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* CUSTOMER VIEW: Received Bids */}
            {isCustomer && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-white mb-4">Gelen Teklifler ({customerBids.length})</h2>
                
                {customerBids.length === 0 ? (
                  <div className="glass p-6 rounded-2xl text-center text-gray-400">
                    Henüz teklif gelmedi. Üreticiler talebinizi inceliyor.
                  </div>
                ) : (
                  customerBids.map((bid) => (
                    <div key={bid.id} className="glass p-5 rounded-xl border border-border/50 hover:border-primary/50 transition-colors">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                           <h3 className="font-bold text-white">{bid.vendors?.company_name}</h3>
                           <div className="flex gap-2 text-xs text-gray-400 mt-1">
                             {bid.shipping_included && <span className="flex items-center gap-1"><Truck className="w-3 h-3"/> Nakliye</span>}
                             {bid.warranty_months > 0 && <span className="flex items-center gap-1 text-primary"><ShieldCheck className="w-3 h-3"/> {bid.warranty_months} Ay Garanti</span>}
                           </div>
                        </div>
                        <span className="text-xl font-bold text-green-400">₺{bid.price}</span>
                      </div>
                      <p className="text-sm text-gray-400 mb-4">{bid.notes}</p>
                      
                      <div className="flex gap-2">
                        <form action={acceptBid} className="flex-1">
                          <input type="hidden" name="bid_id" value={bid.id} />
                          <input type="hidden" name="request_id" value={req.id} />
                          <button type="submit" className="w-full bg-white text-black py-2 rounded-lg text-sm font-semibold hover:bg-gray-200">Kabul Et</button>
                        </form>
                        <Link href={`/requests/${req.id}/chat?vendor=${bid.vendor_id}`} className="flex-1 border border-border text-white py-2 rounded-lg text-sm font-medium hover:bg-white/5 flex items-center justify-center gap-2">
                          <MessageSquare className="w-4 h-4" /> Mesaj
                        </Link>
                        <form action={deleteBid} className="shrink-0">
                          <input type="hidden" name="bid_id" value={bid.id} />
                          <input type="hidden" name="request_id" value={req.id} />
                          <button type="submit" className="bg-destructive/20 text-destructive p-2 rounded-lg hover:bg-destructive/30 transition-colors h-full" title="Teklifi Reddet">
                            Reddet
                          </button>
                        </form>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
}

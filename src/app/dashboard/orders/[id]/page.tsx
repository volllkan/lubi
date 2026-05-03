import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Package, Truck, Image as ImageIcon, MessageSquare, Star, AlertTriangle } from "lucide-react";
import Link from "next/link";
import OrderUpdateForm from "./OrderUpdateForm";
import ReviewForm from "./ReviewForm";
import DisputeForm from "./DisputeForm";

const statusMap: Record<string, { label: string; icon: any; color: string; step: number }> = {
  pending: { label: "Sipariş Onaylandı", icon: Clock, color: "text-gray-400", step: 1 },
  not_started: { label: "Üretime Hazırlanıyor", icon: Package, color: "text-blue-400", step: 2 },
  cutting: { label: "Kesim Aşamasında", icon: Package, color: "text-indigo-400", step: 3 },
  painting: { label: "Boya/Cila Aşamasında", icon: Package, color: "text-purple-400", step: 4 },
  shipped: { label: "Kargoya Verildi", icon: Truck, color: "text-orange-400", step: 5 },
  delivered: { label: "Teslim Edildi", icon: CheckCircle2, color: "text-green-500", step: 6 },
};

export default async function OrderTrackingPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const order_id = params.id;

  const { data: order } = await supabase
    .from("orders")
    .select(`*, requests(title, dimensions, material_preference), profiles(full_name, email), vendors(company_name, profile_id)`)
    .eq("id", order_id)
    .single();

  if (!order) return notFound();

  const isCustomer = user.id === order.customer_id;
  const isVendor = user.id === order.vendors?.profile_id;

  if (!isCustomer && !isVendor) return notFound();

  const { data: updates } = await supabase
    .from("order_updates")
    .select("*")
    .eq("order_id", order_id)
    .order("created_at", { ascending: false });

  // Mevcut yorum var mı?
  const { data: existingReview } = await supabase
    .from("reviews")
    .select("id, rating, title, body")
    .eq("order_id", order_id)
    .single();

  // Açık dispute var mı?
  const { data: existingDispute } = await supabase
    .from("disputes")
    .select("id, status, reason")
    .eq("order_id", order_id)
    .order("created_at", { ascending: false })
    .limit(1);

  const activeDispute = existingDispute?.[0] || null;
  const currentStep = statusMap[order.production_status]?.step || 1;
  const isDelivered = order.production_status === "delivered";

  return (
    <div className="min-h-screen bg-background text-foreground pt-10 pb-20">
      <div className="container mx-auto max-w-5xl px-4 md:px-0">
        <Link
          href={isCustomer ? "/dashboard/customer" : "/dashboard/vendor"}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Panale Dön
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Timeline (Sol) */}
          <div className="lg:col-span-2 space-y-8">
            <div className="glass p-8 rounded-2xl">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-white mb-2">{order.requests?.title}</h1>
                  <p className="text-gray-400">
                    {isCustomer ? `Üretici: ${order.vendors?.company_name}` : `Müşteri: ${order.profiles?.full_name}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500 mb-1">Sipariş Tutarı</p>
                  <p className="text-2xl font-bold text-green-400">₺{order.total_amount}</p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-12 mt-8">
                <div className="flex justify-between mb-2">
                  {Object.entries(statusMap).map(([key, val]) => (
                    <div key={key} className={`flex flex-col items-center ${currentStep >= val.step ? val.color : 'text-gray-600'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 ${currentStep >= val.step ? 'bg-current/20' : 'bg-gray-800'}`}>
                        <val.icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] md:text-xs text-center hidden md:block">{val.label}</span>
                    </div>
                  ))}
                </div>
                <div className="relative w-full h-2 bg-gray-800 rounded-full mt-4">
                  <div
                    className="absolute top-0 left-0 h-full bg-primary rounded-full transition-all duration-1000"
                    style={{ width: `${((currentStep - 1) / 5) * 100}%` }}
                  />
                </div>
              </div>

              <h2 className="text-xl font-semibold text-white mb-6">Üretim Geçmişi</h2>
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
                {updates?.length === 0 ? (
                  <p className="text-center text-gray-500 italic py-10">Henüz bir üretim güncellemesi girilmedi.</p>
                ) : (
                  updates?.map((update) => {
                    const StatusIcon = statusMap[update.status]?.icon || Clock;
                    const statusColor = statusMap[update.status]?.color || "text-gray-400";
                    return (
                      <div key={update.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-card shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow shadow-black ${statusColor}`}>
                          <StatusIcon className="w-4 h-4" />
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] glass p-4 rounded-xl border border-border/50">
                          <div className="flex justify-between items-center mb-2">
                            <span className={`font-bold text-sm ${statusColor}`}>{statusMap[update.status]?.label || update.status}</span>
                            <time className="text-xs text-gray-500">{new Date(update.created_at).toLocaleDateString('tr-TR')} {new Date(update.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</time>
                          </div>
                          {update.note && <p className="text-sm text-gray-300 mb-3">{update.note}</p>}
                          {update.media_url && (
                            <a href={update.media_url} target="_blank" rel="noopener noreferrer" className="block relative aspect-video rounded-lg overflow-hidden group/img">
                              <img src={update.media_url} alt="Üretim Aşaması" className="w-full h-full object-cover transition-transform group-hover/img:scale-105" />
                              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity">
                                <ImageIcon className="w-6 h-6 text-white" />
                              </div>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Review Section (Müşteriye, teslim sonrası) */}
            {isCustomer && isDelivered && (
              <div className="glass p-8 rounded-2xl border border-primary/20">
                {existingReview ? (
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <Star className="w-5 h-5 text-primary fill-primary" />
                      <h2 className="text-xl font-bold text-white">Değerlendirmeniz</h2>
                    </div>
                    <div className="flex gap-1 mb-3">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className={`w-5 h-5 ${s <= existingReview.rating ? 'text-primary fill-primary' : 'text-gray-600'}`} />
                      ))}
                    </div>
                    {existingReview.title && <p className="font-semibold text-white mb-1">{existingReview.title}</p>}
                    {existingReview.body && <p className="text-gray-400 text-sm">{existingReview.body}</p>}
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-5 h-5 text-primary" />
                      <h2 className="text-xl font-bold text-white">Değerlendirme Yap</h2>
                    </div>
                    <p className="text-gray-400 text-sm mb-6">Ürününüzü teslim aldınız. Üreticiyi değerlendirerek topluluğa katkıda bulunun.</p>
                    <ReviewForm orderId={order_id} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {isVendor && !isDelivered && (
              <div className="glass p-6 rounded-2xl">
                <h2 className="text-xl font-bold text-white mb-4">Durumu Güncelle</h2>
                <OrderUpdateForm orderId={order_id} currentStatus={order.production_status} />
              </div>
            )}

            <div className="glass p-6 rounded-2xl border border-primary/20 bg-primary/5">
              <h3 className="font-bold text-primary mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> Escrow Güvencesi
              </h3>
              <p className="text-sm text-gray-300">
                Sipariş tutarı <span className="font-bold text-white">₺{order.total_amount}</span>, ürün teslim edilene kadar güvenli havuzda tutulmaktadır.
              </p>
            </div>

            <div className="glass p-6 rounded-2xl">
              <h3 className="font-bold text-white mb-4">Sipariş Özeti</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-gray-500">Talep:</span>
                  <span className="text-gray-300 truncate max-w-[150px]">{order.requests?.title}</span>
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-gray-500">Tarih:</span>
                  <span className="text-gray-300">{new Date(order.created_at).toLocaleDateString('tr-TR')}</span>
                </div>
                <div className="flex justify-between border-b border-border/50 pb-2">
                  <span className="text-gray-500">Ölçüler:</span>
                  <span className="text-gray-300">{order.requests?.dimensions || '-'}</span>
                </div>
              </div>
              <Link href={`/requests/${order.request_id}/chat`} className="mt-6 w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-medium transition-colors">
                <MessageSquare className="w-4 h-4" /> {isCustomer ? 'Üreticiye' : 'Müşteriye'} Mesaj At
              </Link>
            </div>

            {/* Dispute Bölümü */}
            {activeDispute ? (
              <div className="glass p-6 rounded-2xl border border-yellow-500/30 bg-yellow-500/5">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  <h3 className="font-bold text-white">Aktif Anlaşmazlık</h3>
                </div>
                <p className="text-sm text-gray-400 mb-2">{activeDispute.reason}</p>
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  activeDispute.status === 'open' ? 'bg-yellow-500/20 text-yellow-400' :
                  activeDispute.status === 'reviewing' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-green-500/20 text-green-400'
                }`}>
                  {activeDispute.status === 'open' ? 'İnceleme Bekliyor' :
                   activeDispute.status === 'reviewing' ? 'İnceleniyor' : 'Çözümlendi'}
                </span>
              </div>
            ) : (
              !isDelivered === false || isDelivered ? (
                <div className="glass p-6 rounded-2xl border border-border/40">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-5 h-5 text-gray-500" />
                    <h3 className="font-bold text-gray-300">Sorun Mu Var?</h3>
                  </div>
                  <p className="text-sm text-gray-500 mb-4">Sipariş hakkında bir anlaşmazlık yaşıyorsanız bildirin.</p>
                  <DisputeForm orderId={order_id} />
                </div>
              ) : null
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

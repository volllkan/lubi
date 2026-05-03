import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Star, MapPin, Shield, Package, MessageSquare, ChevronRight, Award, Clock } from "lucide-react";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: vendor } = await supabase
    .from("vendors")
    .select("company_name, city, bio")
    .eq("id", id)
    .single();
  return {
    title: vendor ? `${vendor.company_name} | Lumina Üretici Profili` : "Üretici Profili",
    description: vendor?.bio || `${vendor?.company_name} atölyesini inceleyin`,
  };
}

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "lg" }) {
  const stars = [1, 2, 3, 4, 5];
  const sz = size === "lg" ? "w-6 h-6" : "w-4 h-4";
  return (
    <div className="flex gap-0.5">
      {stars.map((s) => (
        <Star
          key={s}
          className={`${sz} ${s <= Math.round(rating) ? "text-yellow-400 fill-yellow-400" : "text-gray-600"}`}
        />
      ))}
    </div>
  );
}

export default async function VendorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: vendor } = await supabase
    .from("vendors")
    .select("*, profiles(full_name, email, avatar_url)")
    .eq("id", id)
    .single();

  if (!vendor) return notFound();

  const { data: reviews } = await supabase
    .from("reviews")
    .select("*, profiles!reviewer_id(full_name, avatar_url)")
    .eq("vendor_id", id)
    .eq("is_visible", true)
    .order("created_at", { ascending: false });

  const avgQuality = reviews?.length
    ? reviews.reduce((a, r) => a + (r.quality_score || 0), 0) / reviews.filter(r => r.quality_score).length
    : 0;
  const avgDelivery = reviews?.length
    ? reviews.reduce((a, r) => a + (r.delivery_score || 0), 0) / reviews.filter(r => r.delivery_score).length
    : 0;
  const avgComm = reviews?.length
    ? reviews.reduce((a, r) => a + (r.communication_score || 0), 0) / reviews.filter(r => r.communication_score).length
    : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative bg-gradient-to-b from-primary/10 to-background border-b border-border">
        <div className="container mx-auto px-6 md:px-12 py-20 pt-28">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* Avatar */}
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-4xl font-bold text-white shrink-0 shadow-2xl">
              {vendor.company_name.charAt(0)}
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="text-3xl md:text-4xl font-bold text-white">{vendor.company_name}</h1>
                {vendor.is_verified && (
                  <span className="flex items-center gap-1 bg-green-500/20 text-green-400 text-xs font-bold px-3 py-1 rounded-full border border-green-500/30">
                    <Shield className="w-3 h-3" /> Doğrulanmış Üretici
                  </span>
                )}
              </div>

              {vendor.city && (
                <p className="text-gray-400 flex items-center gap-1 mb-4">
                  <MapPin className="w-4 h-4" /> {vendor.city}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <StarRating rating={vendor.rating || 0} size="lg" />
                  <span className="text-2xl font-bold text-white">{vendor.rating?.toFixed(1) || "—"}</span>
                  <span className="text-gray-400 text-sm">({vendor.review_count || 0} değerlendirme)</span>
                </div>
              </div>

              {vendor.bio && (
                <p className="mt-4 text-gray-300 max-w-2xl leading-relaxed">{vendor.bio}</p>
              )}
            </div>

            {/* CTA */}
            <div className="flex flex-col gap-3 w-full md:w-auto">
              <Link
                href="/requests/new"
                className="bg-white text-black font-semibold px-6 py-3 rounded-xl hover:bg-gray-200 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Package className="w-4 h-4" /> Talep Oluştur
              </Link>
              <Link
                href="/requests"
                className="border border-border text-white font-medium px-6 py-3 rounded-xl hover:bg-white/5 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" /> Tekliflerimi Gör
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 md:px-12 py-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left — Stats & Info */}
        <div className="space-y-6">
          {/* Rating breakdown */}
          {(vendor.review_count || 0) > 0 && (
            <div className="glass border border-border rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-5">Değerlendirme Özeti</h2>
              <div className="space-y-4">
                {[
                  { label: "Kalite", value: avgQuality },
                  { label: "Teslimat", value: avgDelivery },
                  { label: "İletişim", value: avgComm },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400">{label}</span>
                      <span className="text-white font-medium">{value ? value.toFixed(1) : "—"}</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-purple-500 rounded-full transition-all"
                        style={{ width: `${value ? (value / 5) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vendor Info */}
          <div className="glass border border-border rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">Atölye Bilgileri</h2>
            {vendor.address && (
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Adres</p>
                <p className="text-gray-300 text-sm">{vendor.address}</p>
              </div>
            )}
            {vendor.city && (
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Şehir</p>
                <p className="text-gray-300 text-sm">{vendor.city}</p>
              </div>
            )}
            {vendor.tax_office && (
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Vergi Dairesi</p>
                <p className="text-gray-300 text-sm">{vendor.tax_office}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Üye Tarihi</p>
              <p className="text-gray-300 text-sm">
                {new Date(vendor.created_at).toLocaleDateString("tr-TR", { year: "numeric", month: "long" })}
              </p>
            </div>
          </div>

          {/* Badges */}
          <div className="glass border border-border rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-4">Rozetler</h2>
            <div className="flex flex-wrap gap-2">
              {vendor.is_verified && (
                <span className="flex items-center gap-1 text-xs bg-green-500/10 text-green-400 border border-green-500/20 px-3 py-1.5 rounded-full">
                  <Shield className="w-3 h-3" /> Doğrulanmış
                </span>
              )}
              {(vendor.review_count || 0) >= 5 && (
                <span className="flex items-center gap-1 text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-3 py-1.5 rounded-full">
                  <Award className="w-3 h-3" /> Deneyimli
                </span>
              )}
              {(vendor.rating || 0) >= 4.5 && (
                <span className="flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/20 px-3 py-1.5 rounded-full">
                  <Star className="w-3 h-3" /> Üst Seviye
                </span>
              )}
              {(vendor.review_count || 0) === 0 && (
                <span className="text-sm text-gray-500">Henüz rozet kazanılmadı.</span>
              )}
            </div>
          </div>
        </div>

        {/* Right — Reviews */}
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold text-white mb-6">
            Müşteri Değerlendirmeleri
            {(reviews?.length || 0) > 0 && (
              <span className="ml-2 text-lg text-gray-400 font-normal">({reviews?.length})</span>
            )}
          </h2>

          {!reviews?.length ? (
            <div className="glass border border-dashed border-border rounded-2xl p-12 text-center">
              <Star className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">Henüz değerlendirme yok.</p>
              <p className="text-gray-600 text-sm mt-1">Bu üretici ile çalışan ilk siz olun!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="glass border border-border rounded-2xl p-6">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/50 to-purple-600/50 flex items-center justify-center text-white font-bold text-sm">
                        {(review.profiles as any)?.full_name?.charAt(0) || "?"}
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          {(review.profiles as any)?.full_name || "Gizli Müşteri"}
                        </p>
                        <p className="text-gray-500 text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(review.created_at).toLocaleDateString("tr-TR")}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <StarRating rating={review.rating} />
                      <p className="text-yellow-400 font-bold text-sm mt-1">{review.rating}.0 / 5</p>
                    </div>
                  </div>

                  {review.title && (
                    <h3 className="text-white font-semibold mb-1">{review.title}</h3>
                  )}
                  {review.body && (
                    <p className="text-gray-300 text-sm leading-relaxed mb-4">{review.body}</p>
                  )}

                  {(review.quality_score || review.delivery_score || review.communication_score) && (
                    <div className="flex flex-wrap gap-3 pt-3 border-t border-border/50">
                      {review.quality_score && (
                        <span className="text-xs bg-white/5 text-gray-300 px-3 py-1 rounded-full">
                          Kalite: {review.quality_score}/5
                        </span>
                      )}
                      {review.delivery_score && (
                        <span className="text-xs bg-white/5 text-gray-300 px-3 py-1 rounded-full">
                          Teslimat: {review.delivery_score}/5
                        </span>
                      )}
                      {review.communication_score && (
                        <span className="text-xs bg-white/5 text-gray-300 px-3 py-1 rounded-full">
                          İletişim: {review.communication_score}/5
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

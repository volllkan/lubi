import { createClient } from "@/utils/supabase/server";
import { verifyVendor } from "@/app/actions/admin";
import { Shield, Star, CheckCircle, XCircle, MapPin, ExternalLink } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Üretici Onayları | Admin" };

export default async function AdminVendorsPage() {
  const supabase = await createClient();

  const { data: vendors } = await supabase
    .from("vendors")
    .select("*, profiles(full_name, email)")
    .order("created_at", { ascending: false });

  const pending = vendors?.filter(v => !v.is_verified) || [];
  const verified = vendors?.filter(v => v.is_verified) || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Üretici Yönetimi</h1>
        <p className="text-gray-400 mt-1">{pending.length} onay bekliyor · {verified.length} doğrulanmış</p>
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-yellow-400" /> Onay Bekleyenler
          </h2>
          {pending.map((vendor) => (
            <div key={vendor.id} className="glass border border-yellow-500/30 rounded-2xl p-6">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center text-xl font-bold text-white shrink-0">
                  {vendor.company_name.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-white font-bold">{vendor.company_name}</h3>
                    <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded-full">Onay Bekliyor</span>
                  </div>
                  <p className="text-gray-400 text-sm">{(vendor.profiles as any)?.email}</p>
                  <div className="flex flex-wrap gap-4 mt-1 text-sm text-gray-500">
                    {vendor.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{vendor.city}</span>}
                    {vendor.tax_no && <span>Vergi No: {vendor.tax_no}</span>}
                  </div>
                  {vendor.bio && <p className="text-gray-400 text-sm mt-2 line-clamp-2">{vendor.bio}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/vendors/${vendor.id}`} target="_blank" className="border border-border text-gray-300 text-sm px-3 py-2 rounded-lg hover:bg-white/5 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" /> Profil
                  </Link>
                  <form action={verifyVendor} className="flex gap-2">
                    <input type="hidden" name="vendor_id" value={vendor.id} />
                    <input type="hidden" name="is_verified" value="true" />
                    <button type="submit" className="bg-green-500 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-600 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" /> Onayla
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!pending.length && (
        <div className="glass border border-green-500/20 rounded-2xl p-10 text-center">
          <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
          <p className="text-white font-semibold">Onay bekleyen üretici yok!</p>
        </div>
      )}

      {/* Verified */}
      {verified.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" /> Doğrulanmış Üreticiler ({verified.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verified.map((vendor) => (
              <div key={vendor.id} className="glass border border-green-500/20 rounded-xl p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center text-white font-bold shrink-0">
                  {vendor.company_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{vendor.company_name}</p>
                  <div className="flex items-center gap-2 text-sm">
                    <Star className="w-3 h-3 text-yellow-400" />
                    <span className="text-gray-400">{vendor.rating?.toFixed(1) || "—"} ({vendor.review_count || 0})</span>
                    {vendor.city && <span className="text-gray-500">· {vendor.city}</span>}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/vendors/${vendor.id}`} target="_blank" className="text-primary text-xs hover:underline">
                    Profil
                  </Link>
                  <form action={verifyVendor}>
                    <input type="hidden" name="vendor_id" value={vendor.id} />
                    <input type="hidden" name="is_verified" value="false" />
                    <button type="submit" className="text-red-400 text-xs hover:text-red-300 flex items-center gap-1">
                      <XCircle className="w-3 h-3" /> Kaldır
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

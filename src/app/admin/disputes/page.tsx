import { createClient } from "@/utils/supabase/server";
import { resolveDispute } from "@/app/actions/admin";
import { AlertTriangle, CheckCircle, Clock } from "lucide-react";

export const metadata = { title: "Anlaşmazlıklar | Admin" };

const RESOLUTION_OPTIONS = [
  { value: "full_refund", label: "Tam İade" },
  { value: "partial_refund", label: "Kısmi İade" },
  { value: "release_payment", label: "Ödemeyi Serbest Bırak" },
  { value: "cancelled", label: "İptal Et" },
];

export default async function AdminDisputesPage() {
  const supabase = await createClient();

  const { data: disputes } = await supabase
    .from("disputes")
    .select(`
      *,
      profiles!opened_by(full_name, email),
      orders(total_amount, production_status, customer_id, vendor_id)
    `)
    .order("created_at", { ascending: false });

  const open = disputes?.filter(d => d.status === "open") || [];
  const resolved = disputes?.filter(d => d.status !== "open") || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Anlaşmazlık Yönetimi</h1>
        <p className="text-gray-400 mt-1">{open.length} açık · {resolved.length} çözümlendi</p>
      </div>

      {/* Open disputes */}
      {open.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" /> Açık Anlaşmazlıklar
          </h2>
          {open.map((dispute) => (
            <div key={dispute.id} className="glass border border-red-500/30 rounded-2xl p-6">
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="bg-red-500/20 text-red-400 text-xs font-bold px-2 py-1 rounded-full uppercase">Açık</span>
                    <span className="text-gray-500 text-xs">{new Date(dispute.created_at).toLocaleDateString("tr-TR")}</span>
                  </div>
                  <h3 className="text-white font-bold text-lg mb-1">{dispute.reason}</h3>
                  {dispute.description && (
                    <p className="text-gray-400 text-sm mb-3">{dispute.description}</p>
                  )}
                  <div className="flex flex-wrap gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Açan:</span>{" "}
                      <span className="text-white">{(dispute.profiles as any)?.full_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500">Sipariş tutarı:</span>{" "}
                      <span className="text-green-400 font-semibold">₺{(dispute.orders as any)?.total_amount}</span>
                    </div>
                  </div>
                </div>

                {/* Resolve form */}
                <form action={resolveDispute} className="flex flex-col gap-3 md:w-72">
                  <input type="hidden" name="dispute_id" value={dispute.id} />
                  <select
                    name="resolution"
                    required
                    className="bg-black/50 border border-border text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option value="">Karar seçin...</option>
                    {RESOLUTION_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <textarea
                    name="resolution_note"
                    placeholder="Admin notu (opsiyonel)..."
                    rows={2}
                    className="bg-black/50 border border-border text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  />
                  <button
                    type="submit"
                    className="bg-white text-black text-sm font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Çözüme Kavuştur
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}

      {!open.length && (
        <div className="glass border border-green-500/20 rounded-2xl p-12 text-center">
          <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
          <p className="text-white font-semibold">Açık anlaşmazlık yok!</p>
          <p className="text-gray-500 text-sm mt-1">Tüm anlaşmazlıklar çözüme kavuşturulmuş.</p>
        </div>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-400" /> Geçmiş Anlaşmazlıklar
          </h2>
          <div className="space-y-3">
            {resolved.map((dispute) => (
              <div key={dispute.id} className="glass border border-border rounded-xl p-4 flex items-center gap-4">
                <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
                <div className="flex-1">
                  <p className="text-white font-medium">{dispute.reason}</p>
                  <p className="text-gray-500 text-xs">
                    {(dispute.profiles as any)?.full_name} · Karar: {dispute.resolution || "—"} · {new Date(dispute.resolved_at || dispute.created_at).toLocaleDateString("tr-TR")}
                  </p>
                </div>
                <span className="text-xs bg-green-500/10 text-green-400 px-2 py-1 rounded-full capitalize">
                  {dispute.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

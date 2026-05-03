import { createClient } from "@/utils/supabase/server";
import { TrendingUp, Package, AlertTriangle, Shield, Users, ArrowRight } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Admin Paneli | Lumina" };

function MetricCard({ title, value, icon: Icon, color, href }: {
  title: string; value: string | number; icon: any; color: string; href?: string;
}) {
  const inner = (
    <div className={`glass border ${color} rounded-2xl p-6 flex items-center gap-4 hover:scale-[1.02] transition-transform`}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color.replace('border-', 'bg-').replace('/30', '/20')}`}>
        <Icon className={`w-6 h-6 ${color.replace('border-', 'text-').replace('/30', '')}`} />
      </div>
      <div className="flex-1">
        <p className="text-sm text-gray-400">{title}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
      </div>
      {href && <ArrowRight className="w-4 h-4 text-gray-500" />}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [
    { count: totalOrders },
    { count: openRequests },
    { count: openDisputes },
    { count: pendingVendors },
    { count: totalUsers },
    { data: recentOrders },
    { data: recentDisputes },
  ] = await Promise.all([
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("requests").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("disputes").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("vendors").select("*", { count: "exact", head: true }).eq("is_verified", false),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("total_amount, created_at, production_status").order("created_at", { ascending: false }).limit(5),
    supabase.from("disputes").select("*, profiles!opened_by(full_name), orders(total_amount)").eq("status", "open").order("created_at", { ascending: false }).limit(5),
  ]);

  const gmv = recentOrders?.reduce((s, o) => s + (o.total_amount || 0), 0) || 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Platform Özeti</h1>
        <p className="text-gray-400 mt-1">Lumina Marketplace yönetim paneli</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <MetricCard title="Toplam GMV" value={`₺${gmv.toLocaleString("tr-TR")}`} icon={TrendingUp} color="border-green-500/30" />
        <MetricCard title="Toplam Sipariş" value={totalOrders || 0} icon={Package} color="border-blue-500/30" />
        <MetricCard title="Açık Talepler" value={openRequests || 0} icon={Users} color="border-primary/30" />
        <MetricCard title="Açık Anlaşmazlıklar" value={openDisputes || 0} icon={AlertTriangle} color="border-red-500/30" href="/admin/disputes" />
        <MetricCard title="Onay Bekleyen Üreticiler" value={pendingVendors || 0} icon={Shield} color="border-yellow-500/30" href="/admin/vendors" />
        <MetricCard title="Toplam Kullanıcı" value={totalUsers || 0} icon={Users} color="border-purple-500/30" href="/admin/users" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Son Siparişler */}
        <div className="glass border border-border rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-4">Son Siparişler</h2>
          <div className="space-y-3">
            {recentOrders?.map((o, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  o.production_status === "delivered" ? "bg-green-500/20 text-green-400" :
                  o.production_status === "shipped" ? "bg-blue-500/20 text-blue-400" :
                  "bg-yellow-500/20 text-yellow-400"
                }`}>{o.production_status}</span>
                <span className="text-white font-semibold">₺{o.total_amount?.toLocaleString("tr-TR")}</span>
                <span className="text-gray-500 text-xs">{new Date(o.created_at).toLocaleDateString("tr-TR")}</span>
              </div>
            ))}
            {!recentOrders?.length && <p className="text-gray-500 text-sm">Henüz sipariş yok.</p>}
          </div>
        </div>

        {/* Açık Anlaşmazlıklar */}
        <div className="glass border border-red-500/20 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-white">Açık Anlaşmazlıklar</h2>
            <Link href="/admin/disputes" className="text-xs text-primary hover:underline">Tümünü Gör →</Link>
          </div>
          <div className="space-y-3">
            {recentDisputes?.map((d) => (
              <div key={d.id} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{d.reason}</p>
                  <p className="text-gray-500 text-xs">{(d.profiles as any)?.full_name} · ₺{(d.orders as any)?.total_amount}</p>
                </div>
                <Link href="/admin/disputes" className="text-xs text-primary shrink-0">İncele</Link>
              </div>
            ))}
            {!recentDisputes?.length && <p className="text-gray-500 text-sm">Açık anlaşmazlık yok 🎉</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

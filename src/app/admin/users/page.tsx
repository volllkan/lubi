import { createClient } from "@/utils/supabase/server";
import { Users, Shield, User } from "lucide-react";

export const metadata = { title: "Kullanıcılar | Admin" };

export default async function AdminUsersPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  const customers = profiles?.filter(p => p.role === "customer") || [];
  const vendors = profiles?.filter(p => p.role === "vendor") || [];
  const admins = profiles?.filter(p => p.role === "admin") || [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Kullanıcı Yönetimi</h1>
        <p className="text-gray-400 mt-1">
          {profiles?.length || 0} toplam · {customers.length} müşteri · {vendors.length} üretici · {admins.length} admin
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "Müşteriler", count: customers.length, icon: User, color: "border-blue-500/30" },
          { label: "Üreticiler", count: vendors.length, icon: Shield, color: "border-green-500/30" },
          { label: "Adminler", count: admins.length, icon: Users, color: "border-red-500/30" },
        ].map(({ label, count, icon: Icon, color }) => (
          <div key={label} className={`glass border ${color} rounded-xl p-4 flex items-center gap-3`}>
            <Icon className="w-8 h-8 text-gray-400" />
            <div>
              <p className="text-2xl font-bold text-white">{count}</p>
              <p className="text-gray-400 text-sm">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="glass border border-border rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-white">Tüm Kullanıcılar</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-4 py-3">Ad</th>
                <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-4 py-3">E-posta</th>
                <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-4 py-3">Rol</th>
                <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-4 py-3">Kayıt Tarihi</th>
              </tr>
            </thead>
            <tbody>
              {profiles?.map((profile) => (
                <tr key={profile.id} className="border-b border-border/50 hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/30 to-purple-600/30 flex items-center justify-center text-white text-xs font-bold">
                        {profile.full_name?.charAt(0) || "?"}
                      </div>
                      <span className="text-white text-sm">{profile.full_name || "—"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-sm">{profile.email}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      profile.role === "admin" ? "bg-red-500/20 text-red-400" :
                      profile.role === "vendor" ? "bg-green-500/20 text-green-400" :
                      "bg-blue-500/20 text-blue-400"
                    }`}>{profile.role}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-sm">
                    {new Date(profile.created_at).toLocaleDateString("tr-TR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!profiles?.length && (
            <div className="text-center py-12 text-gray-500">Kullanıcı bulunamadı.</div>
          )}
        </div>
      </div>
    </div>
  );
}

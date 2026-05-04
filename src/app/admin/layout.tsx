import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Shield, LayoutDashboard, AlertTriangle, Users, LogOut } from "lucide-react";
import { signout } from "@/app/actions/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  console.log("[AdminLayout] Giriş yapan kullanıcı ID:", user?.id);

  if (!user) {
    console.log("[AdminLayout] Kullanıcı bulunamadı, login'e yönlendiriliyor.");
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  console.log("[AdminLayout] Veritabanından gelen profil:", profile);
  console.log("[AdminLayout] Varsa Hata:", error);

  if (profile?.role !== "admin") {
    console.log("[AdminLayout] Rol admin değil (", profile?.role, "), yönlendiriliyor.");
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 p-6 flex flex-col hidden md:flex shrink-0">
        <Link href="/" className="mb-10 text-xl font-bold flex items-center gap-2 text-white">
          <div className="w-6 h-6 bg-red-500 rounded-sm flex items-center justify-center text-white text-sm font-bold">A</div>
          Admin Paneli
        </Link>

        <nav className="flex-1 flex flex-col gap-1">
          <Link href="/admin" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <LayoutDashboard className="w-5 h-5" /> Özet
          </Link>
          <Link href="/admin/disputes" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <AlertTriangle className="w-5 h-5" /> Anlaşmazlıklar
          </Link>
          <Link href="/admin/vendors" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <Shield className="w-5 h-5" /> Üretici Onayları
          </Link>
          <Link href="/admin/users" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <Users className="w-5 h-5" /> Kullanıcılar
          </Link>
        </nav>

        <div className="mt-auto pt-4 border-t border-border">
          <p className="text-xs text-gray-500 mb-2">Giriş yapıldı:</p>
          <p className="text-sm text-white font-medium mb-3">{profile?.full_name || user.email}</p>
          <form action={signout}>
            <button type="submit" className="flex items-center gap-2 text-gray-400 hover:text-destructive transition-colors text-sm w-full">
              <LogOut className="w-4 h-4" /> Çıkış Yap
            </button>
          </form>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto p-6 md:p-10">
        {children}
      </main>
    </div>
  );
}

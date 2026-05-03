import { createClient } from "@/utils/supabase/server";
import { signout } from "@/app/actions/auth";
import { LogOut, LayoutDashboard, User, Bell } from "lucide-react";
import Link from "next/link";
import { MessageSquare, Inbox } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = user?.user_metadata?.role || 'customer';
  const isVendor = role === 'vendor';

  // Son 20 bildirimi getir
  const { data: notifications } = user
    ? await supabase
        .from("notifications")
        .select("id, type, title, body, link, is_read, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20)
    : { data: [] };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 p-6 flex flex-col hidden md:flex">
        <Link href="/" className="mb-10 text-xl font-bold flex items-center gap-2 text-white">
           <div className="w-6 h-6 bg-primary rounded-sm flex items-center justify-center text-primary-foreground text-sm">L</div>
           Lumina
        </Link>
        
        <nav className="flex-1 flex flex-col gap-1">
          <Link href={isVendor ? "/dashboard/vendor" : "/dashboard/customer"} className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <LayoutDashboard className="w-5 h-5" />
            Özet
          </Link>
          
          {isVendor ? (
            <>
              <Link href="/dashboard/vendor/bids" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
                <MessageSquare className="w-5 h-5" />
                Verdiğim Teklifler
              </Link>
              <Link href="/dashboard/vendor/profile" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
                <User className="w-5 h-5" />
                Profilim
              </Link>
            </>
          ) : (
            <>
              <Link href="/dashboard/customer/bids" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
                <Inbox className="w-5 h-5" />
                Gelen Teklifler
              </Link>
            </>
          )}

          <Link href="/dashboard/notifications" className="flex items-center gap-3 text-gray-300 hover:text-white hover:bg-white/5 px-3 py-2 rounded-md transition-colors">
            <Bell className="w-5 h-5" />
            Bildirimler
          </Link>
        </nav>

        <form action={signout}>
          <button type="submit" className="flex items-center gap-3 text-gray-400 hover:text-destructive hover:bg-destructive/10 px-3 py-2 rounded-md transition-colors w-full mt-auto">
            <LogOut className="w-5 h-5" />
            Çıkış Yap
          </button>
        </form>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 md:p-10">
          <header className="mb-10 flex justify-between items-center bg-card border border-border p-6 rounded-2xl">
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">
                Hoş Geldiniz, {user?.user_metadata?.full_name || 'Kullanıcı'}
              </h1>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
            <div className="flex items-center gap-4">
              {user && (
                <NotificationBell
                  userId={user.id}
                  initialNotifications={notifications || []}
                />
              )}
              <div className="bg-white/5 px-4 py-2 rounded-full text-sm font-medium border border-white/10 text-gray-300">
                Rol: <span className="text-primary">{isVendor ? 'Üretici' : 'Müşteri'}</span>
              </div>
            </div>
          </header>
          {children}
        </div>
      </main>
    </div>
  )
}

import { createClient } from "@/utils/supabase/server";
import { Bell, CheckCheck, MessageSquare, Package, Star, AlertTriangle, DollarSign } from "lucide-react";
import Link from "next/link";
import { markAllNotificationsRead } from "@/app/actions/notifications";

const typeIcons: Record<string, any> = {
  new_bid: DollarSign,
  bid_accepted: CheckCheck,
  bid_rejected: AlertTriangle,
  new_message: MessageSquare,
  order_status_update: Package,
  dispute_opened: AlertTriangle,
  dispute_resolved: CheckCheck,
  review_received: Star,
};

const typeColors: Record<string, string> = {
  new_bid: "text-primary bg-primary/20",
  bid_accepted: "text-green-400 bg-green-500/20",
  bid_rejected: "text-destructive bg-destructive/20",
  new_message: "text-blue-400 bg-blue-500/20",
  order_status_update: "text-orange-400 bg-orange-500/20",
  dispute_opened: "text-yellow-400 bg-yellow-500/20",
  dispute_resolved: "text-green-400 bg-green-500/20",
  review_received: "text-purple-400 bg-purple-500/20",
};

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user?.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const unreadCount = notifications?.filter((n) => !n.is_read).length || 0;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-bold text-white">Bildirimler</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-gray-400 mt-1">{unreadCount} okunmamış bildirim</p>
          )}
        </div>
        {unreadCount > 0 && (
          <form action={markAllNotificationsRead}>
            <button
              type="submit"
              className="text-sm text-primary hover:text-white border border-primary/30 hover:border-white/30 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <CheckCheck className="w-4 h-4" />
              Tümünü Okundu İşaretle
            </button>
          </form>
        )}
      </div>

      {!notifications || notifications.length === 0 ? (
        <div className="glass p-12 rounded-2xl text-center">
          <Bell className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Bildirim Yok</h2>
          <p className="text-gray-400">Teklif aldığınızda, mesaj geldiğinde veya sipariş güncellendiğinde burada göreceksiniz.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const Icon = typeIcons[n.type] || Bell;
            const colorClass = typeColors[n.type] || "text-gray-400 bg-gray-500/20";

            return (
              <Link
                key={n.id}
                href={n.link || "/dashboard"}
                className={`flex items-start gap-4 p-4 rounded-xl border transition-all hover:border-primary/30 ${
                  !n.is_read
                    ? "glass border-primary/20 bg-primary/5"
                    : "border-border/40 hover:bg-white/3"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-semibold text-sm ${!n.is_read ? "text-white" : "text-gray-300"}`}>
                      {n.title}
                    </p>
                    {!n.is_read && (
                      <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-1" />
                    )}
                  </div>
                  {n.body && (
                    <p className="text-sm text-gray-400 mt-0.5 line-clamp-2">{n.body}</p>
                  )}
                  <p className="text-xs text-gray-600 mt-1">
                    {new Date(n.created_at).toLocaleString("tr-TR", {
                      day: "numeric",
                      month: "long",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

type NotificationType =
  | "new_bid"
  | "bid_accepted"
  | "bid_rejected"
  | "new_message"
  | "order_status_update"
  | "dispute_opened"
  | "dispute_resolved"
  | "review_received";

interface CreateNotificationOptions {
  user_id: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
  metadata?: Record<string, any>;
}

/**
 * Dahili yardımcı fonksiyon — diğer server action'lardan çağrılır.
 * Supabase service role kullanarak RLS'yi bypass eder (INSERT yetkisi herkese açık).
 */
export async function createNotification(opts: CreateNotificationOptions) {
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").insert({
    user_id: opts.user_id,
    type: opts.type,
    title: opts.title,
    body: opts.body ?? null,
    link: opts.link ?? null,
    metadata: opts.metadata ?? null,
  });

  if (error) {
    // Bildirim hatası kritik değil, sadece log at
    console.warn("Bildirim oluşturulamadı:", error.message);
  }
}

/** Kullanıcının tüm bildirimlerini okundu olarak işaretler */
export async function markAllNotificationsRead() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  revalidatePath("/dashboard/notifications");
}

/** Tek bir bildirimi okundu olarak işaretler */
export async function markNotificationRead(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const notification_id = formData.get("notification_id") as string;

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notification_id)
    .eq("user_id", user.id);

  revalidatePath("/dashboard/notifications");
}

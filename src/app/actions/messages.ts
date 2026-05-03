"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { createNotification } from "./notifications";

export async function sendMessage(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const request_id = formData.get("request_id") as string;
  const receiver_id = formData.get("receiver_id") as string;
  const content = formData.get("content") as string;

  if (!content.trim()) return;

  const { error } = await supabase.from("messages").insert({
    request_id,
    sender_id: user.id,
    receiver_id,
    content
  });

  if (error) {
    console.error("Mesaj gönderme hatası:", error);
    throw new Error(error.message);
  }

  // Alıcıya bildirim gönder (kendi mesajlarına bildirim gelmesin)
  await createNotification({
    user_id: receiver_id,
    type: "new_message",
    title: "Yeni Mesaj",
    body: content.length > 60 ? content.substring(0, 60) + "..." : content,
    link: `/requests/${request_id}/chat`,
  });

  revalidatePath(`/requests/${request_id}/chat`);
}

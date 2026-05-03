import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import ChatClient from "./ChatClient";

export default async function ChatPage(props: { params: Promise<{ id: string }>, searchParams: Promise<{ vendor?: string }> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return redirect("/login");

  const request_id = params.id;
  
  // Talebi getir
  const { data: req } = await supabase.from("requests").select("*, profiles(full_name)").eq("id", request_id).single();
  if (!req) return notFound();

  let receiver_id = "";
  let receiver_name = "";

  const isCustomer = user.id === req.customer_id;

  // Vendor kontrolü: önce DB'den kendi kaydına bak
  const { data: myVendorRecord } = await supabase
    .from("vendors")
    .select("id")
    .eq("profile_id", user.id)
    .single();
  const isVendor = !!myVendorRecord || user.user_metadata?.role === 'vendor';

  if (isCustomer) {
    if (!searchParams.vendor) return notFound();

    // Önce vendors tablosundan dene (RLS açıksa çalışır)
    const { data: v } = await supabase
      .from("vendors")
      .select("profile_id, company_name")
      .eq("id", searchParams.vendor)
      .single();

    if (v) {
      receiver_id = v.profile_id;
      receiver_name = v.company_name;
    } else {
      // Fallback: bids tablosu üzerinden profile_id'yi bul
      const { data: bidData } = await supabase
        .from("bids")
        .select("vendors(profile_id, company_name)")
        .eq("vendor_id", searchParams.vendor)
        .eq("request_id", request_id)
        .limit(1)
        .single();

      const vendorInfo = bidData?.vendors as any;
      if (!vendorInfo?.profile_id) return notFound();
      receiver_id = vendorInfo.profile_id;
      receiver_name = vendorInfo.company_name || "Üretici";
    }
  } else if (isVendor) {
    receiver_id = req.customer_id;
    receiver_name = req.profiles?.full_name || "Müşteri";
  } else {
    return notFound();
  }

  // Mesajları getir
  const { data: messages } = await supabase
    .from("messages")
    .select("*")
    .eq("request_id", request_id)
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${receiver_id}),and(sender_id.eq.${receiver_id},receiver_id.eq.${user.id})`)
    .order("created_at", { ascending: true });

  return (
    <div className="min-h-screen bg-background text-foreground pt-24 px-4 md:px-0 pb-20 flex flex-col">
      <div className="container mx-auto max-w-3xl flex-1 flex flex-col">
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/requests/${request_id}`} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">{receiver_name} ile Sohbet</h1>
            <p className="text-sm text-gray-400">{req.title}</p>
          </div>
        </div>

        <div className="glass flex-1 rounded-2xl flex flex-col overflow-hidden border border-border/50 max-h-[70vh]">
          <ChatClient 
            initialMessages={messages || []}
            requestId={request_id}
            receiverId={receiver_id}
            currentUserId={user.id}
          />
        </div>
      </div>
    </div>
  );
}

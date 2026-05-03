import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import CheckoutButton from "./CheckoutButton";
import { ShieldCheck, CreditCard, Lock } from "lucide-react";

export const metadata = { title: "Ödeme | Lumina" };

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: order } = await supabase
    .from("orders")
    .select("*, requests(title, category), vendors(company_name)")
    .eq("id", id)
    .eq("customer_id", user.id)
    .single();

  if (!order) return notFound();

  if (order.escrow_status !== "held" || order.production_status !== "pending") {
    redirect(`/dashboard/orders/${id}`);
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CreditCard className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">Güvenli Ödeme</h1>
          <p className="text-gray-400 mt-1">Ödemeniz üretim tamamlanana kadar güvende tutulur</p>
        </div>

        {/* Order summary */}
        <div className="glass border border-border rounded-2xl p-6 mb-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Sipariş Özeti</h2>
          <div className="flex justify-between">
            <span className="text-gray-400">Ürün</span>
            <span className="text-white text-right max-w-[200px]">{(order.requests as any)?.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Üretici</span>
            <span className="text-white">{(order.vendors as any)?.company_name}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-3">
            <span className="text-white font-semibold">Toplam</span>
            <span className="text-2xl font-bold text-primary">₺{order.total_amount.toLocaleString("tr-TR")}</span>
          </div>
        </div>

        {/* Trust badges */}
        <div className="flex gap-3 mb-6">
          {[
            { icon: ShieldCheck, text: "SSL Şifreleme" },
            { icon: Lock, text: "Güvenli Escrow" },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex-1 flex items-center gap-2 bg-white/5 rounded-xl p-3">
              <Icon className="w-4 h-4 text-green-400 shrink-0" />
              <span className="text-xs text-gray-300">{text}</span>
            </div>
          ))}
        </div>

        <CheckoutButton orderId={id} />

        <p className="text-center text-xs text-gray-600 mt-4">
          iyzico güvencesiyle ödeme işlemini gerçekleştiriyorsunuz.
          Ödemeniz üretim tamamlanıp onaylanana kadar serbest bırakılmaz.
        </p>
      </div>
    </div>
  );
}

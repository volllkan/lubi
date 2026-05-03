"use client";

import { useState } from "react";
import { createCheckoutSession } from "@/app/actions/payments";
import { CreditCard, Loader2 } from "lucide-react";

export default function CheckoutButton({ orderId }: { orderId: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formContent, setFormContent] = useState("");

  const handleCheckout = async () => {
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("order_id", orderId);
      const result = await createCheckoutSession(formData);
      if (result?.checkoutFormContent) {
        setFormContent(result.checkoutFormContent);
        // iyzico form içeriğini DOM'a enjekte et
        setTimeout(() => {
          const container = document.getElementById("iyzico-checkout-form");
          if (container) {
            container.innerHTML = result.checkoutFormContent;
            const scripts = container.querySelectorAll("script");
            scripts.forEach((oldScript) => {
              const newScript = document.createElement("script");
              Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
              newScript.textContent = oldScript.textContent;
              oldScript.parentNode?.replaceChild(newScript, oldScript);
            });
          }
        }, 100);
      }
    } catch (err: any) {
      setError(err.message || "Ödeme başlatılamadı.");
    } finally {
      setLoading(false);
    }
  };

  if (formContent) {
    return (
      <div id="iyzico-checkout-form" className="w-full" />
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="bg-destructive/20 border border-destructive/40 text-destructive text-sm px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      <button
        onClick={handleCheckout}
        disabled={loading}
        className="w-full bg-white text-black font-bold py-4 px-6 rounded-xl hover:bg-gray-200 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <CreditCard className="w-5 h-5" />
        )}
        {loading ? "Ödeme Sayfası Açılıyor..." : "Ödemeye Geç"}
      </button>
    </div>
  );
}

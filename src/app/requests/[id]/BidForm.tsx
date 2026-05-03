"use client";

import { useState } from "react";
import { createBid } from "@/app/actions/bids";
import { Send, Truck, ShieldCheck, Loader2 } from "lucide-react";

export default function BidForm({ requestId }: { requestId: string }) {
  const [warrantyIncluded, setWarrantyIncluded] = useState(false);
  const [shippingIncluded, setShippingIncluded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  return (
    <form 
      action={async (formData) => {
        setIsSubmitting(true);
        setErrorMsg("");
        try {
          await createBid(formData);
        } catch (e: any) {
          setErrorMsg(e.message || "Teklif gönderilirken bir hata oluştu.");
          setIsSubmitting(false);
        }
      }} 
      className="space-y-5"
    >
      {errorMsg && (
        <div className="bg-destructive/20 border border-destructive text-destructive p-3 rounded-lg text-sm font-medium">
          {errorMsg}
        </div>
      )}
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="shipping_included" value={shippingIncluded.toString()} />
      <input type="hidden" name="warranty_included" value={warrantyIncluded.toString()} />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Fiyat Teklifi (TL)</label>
          <div className="relative">
            <span className="absolute left-3 top-3 text-gray-500">₺</span>
            <input
              name="price"
              type="number"
              required
              min="1"
              className="w-full bg-black/50 border border-border rounded-lg py-3 pl-8 pr-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
              placeholder="Örn: 15000"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Üretim Süresi (Gün)</label>
          <input
            name="production_days"
            type="number"
            required
            min="1"
            className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
            placeholder="Örn: 15"
          />
        </div>
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => setShippingIncluded(!shippingIncluded)}
          className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
            shippingIncluded ? "bg-primary/20 border-primary text-primary" : "bg-card border-border text-gray-400"
          }`}
        >
          <Truck className="w-4 h-4" />
          <span className="text-sm font-medium">Nakliye Dahil</span>
        </button>

        <button
          type="button"
          onClick={() => setWarrantyIncluded(!warrantyIncluded)}
          className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border transition-colors ${
            warrantyIncluded ? "bg-primary/20 border-primary text-primary" : "bg-card border-border text-gray-400"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span className="text-sm font-medium">Garanti Veriyorum</span>
        </button>
      </div>

      {warrantyIncluded && (
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 animate-in fade-in slide-in-from-top-2">
          <label className="block text-sm font-medium text-primary mb-2">Garanti Süresi (Ay)</label>
          <input
            name="warranty_months"
            type="number"
            required
            min="1"
            className="w-full bg-black/50 border border-primary/30 rounded-lg py-2 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
            placeholder="Örn: 24"
          />
          <p className="text-xs text-primary/70 mt-2">Bu süre zarfında üründen kaynaklı hatalarda müşteriye destek sağlayacağınızı taahhüt edersiniz.</p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Ek Notlar (Opsiyonel)</label>
        <textarea
          name="notes"
          rows={3}
          className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none resize-none"
          placeholder="Malzeme kalitesi, boya türü veya özel bir detay hakkında müşteriye mesajınız..."
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-white text-black hover:bg-gray-200 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        {isSubmitting ? "Teklif Gönderiliyor..." : "Teklifimi Gönder"}
      </button>
    </form>
  );
}

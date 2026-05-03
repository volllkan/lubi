"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { openDispute } from "@/app/actions/disputes";

const REASONS = [
  "Ürün teslim edilmedi",
  "Ürün sipariş ile uyuşmuyor",
  "Ürün hasarlı teslim edildi",
  "Kalite standartları karşılanmadı",
  "Üretici iletişim kurmayı kesti",
  "Diğer",
];

export default function DisputeForm({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("order_id", orderId);

    try {
      await openDispute(formData);
    } catch (err: any) {
      setError(err.message || "Bir hata oluştu.");
      setIsSubmitting(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 border border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 py-2.5 rounded-lg text-sm font-medium transition-colors"
      >
        <AlertTriangle className="w-4 h-4" />
        Anlaşmazlık Bildir
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Anlaşmazlık Sebebi *</label>
        <select
          name="reason"
          required
          className="w-full bg-black/50 border border-border rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-yellow-500/50 outline-none text-sm"
        >
          <option value="">Bir sebep seçin...</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Açıklama</label>
        <textarea
          name="description"
          rows={3}
          placeholder="Durumu detaylı açıklayın..."
          className="w-full bg-black/50 border border-border rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-yellow-500/50 outline-none resize-none text-sm"
        />
      </div>

      {error && (
        <div className="bg-destructive/20 border border-destructive/40 text-destructive text-sm px-4 py-2 rounded-lg">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex-1 border border-border text-gray-400 py-2.5 rounded-lg text-sm hover:bg-white/5 transition-colors"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2 hover:bg-yellow-500/30 transition-colors disabled:opacity-50 text-sm"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Bildir"}
        </button>
      </div>
    </form>
  );
}

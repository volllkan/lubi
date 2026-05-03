"use client";

import { useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { createReview } from "@/app/actions/reviews";

export default function ReviewForm({ orderId }: { orderId: string }) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (rating === 0) { setError("Lütfen bir puan verin."); return; }
    setIsSubmitting(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("rating", String(rating));
    formData.set("order_id", orderId);

    try {
      await createReview(formData);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-4">
        <div className="flex justify-center gap-1 mb-3">
          {[1,2,3,4,5].map(s => (
            <Star key={s} className={`w-6 h-6 ${s <= rating ? 'text-primary fill-primary' : 'text-gray-600'}`} />
          ))}
        </div>
        <p className="text-green-400 font-semibold">Değerlendirmeniz kaydedildi!</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Yıldız Rating */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Genel Puan *</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setRating(s)}
              onMouseEnter={() => setHovered(s)}
              onMouseLeave={() => setHovered(0)}
              className="transition-transform hover:scale-110"
            >
              <Star
                className={`w-8 h-8 transition-colors ${
                  s <= (hovered || rating)
                    ? "text-primary fill-primary"
                    : "text-gray-600"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Alt Kategoriler */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { name: "quality_score", label: "Kalite" },
          { name: "delivery_score", label: "Teslimat" },
          { name: "communication_score", label: "İletişim" },
        ].map((cat) => (
          <div key={cat.name}>
            <label className="block text-xs text-gray-500 mb-1">{cat.label}</label>
            <select
              name={cat.name}
              className="w-full bg-black/50 border border-border rounded-lg py-2 px-2 text-white text-sm focus:ring-1 focus:ring-primary/50 outline-none"
            >
              <option value="">-</option>
              {[1,2,3,4,5].map(v => <option key={v} value={v}>{v} ⭐</option>)}
            </select>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Başlık</label>
        <input
          name="title"
          type="text"
          placeholder="Kısaca özetleyin..."
          className="w-full bg-black/50 border border-border rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Yorum</label>
        <textarea
          name="body"
          rows={3}
          placeholder="Deneyiminizi paylaşın..."
          className="w-full bg-black/50 border border-border rounded-lg py-2.5 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none resize-none text-sm"
        />
      </div>

      {error && (
        <div className="bg-destructive/20 border border-destructive/40 text-destructive text-sm px-4 py-2 rounded-lg">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || rating === 0}
        className="w-full bg-primary text-black font-semibold py-3 rounded-lg flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Değerlendirmeyi Gönder"}
      </button>
    </form>
  );
}

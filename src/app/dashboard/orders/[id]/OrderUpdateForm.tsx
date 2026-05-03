"use client";

import { useState } from "react";
import { updateOrderStatus } from "@/app/actions/orders";
import { createClient } from "@/utils/supabase/client";
import { UploadCloud, Loader2 } from "lucide-react";

interface OrderUpdateFormProps {
  orderId: string;
  currentStatus: string;
}

// Client component kendi status listesini tanımlar (icon içermeyen)
const STATUS_OPTIONS = [
  { value: 'pending',     label: 'Sipariş Onaylandı',     step: 1 },
  { value: 'not_started', label: 'Üretimine Hazırlanıyor', step: 2 },
  { value: 'cutting',     label: 'Kesim Aşamasında',     step: 3 },
  { value: 'painting',    label: 'Boya/Cila Aşamasında', step: 4 },
  { value: 'shipped',     label: 'Kargoya Verildi',      step: 5 },
  { value: 'delivered',   label: 'Teslim Edildi',         step: 6 },
];

export default function OrderUpdateForm({ orderId, currentStatus }: OrderUpdateFormProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediaUrl, setMediaUrl] = useState("");
  const [status, setStatus] = useState(currentStatus);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const supabase = createClient();
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `order_updates/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('public_media')
      .upload(filePath, file);

    if (uploadError) {
      console.error(uploadError);
      alert("Dosya yüklenemedi! (Storage yetkilerini kontrol edin)");
      setIsUploading(false);
      return;
    }

    const { data } = supabase.storage.from('public_media').getPublicUrl(filePath);
    setMediaUrl(data.publicUrl);
    setIsUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isUploading) return;
    
    setIsSubmitting(true);
    setError("");
    setSuccess(false);

    const formData = new FormData();
    formData.append("order_id", orderId);
    formData.append("status", status);
    formData.append("note", note);
    if (mediaUrl) formData.append("media_url", mediaUrl);

    console.log("[OrderUpdateForm] Gönderilen veri:", { orderId, status, note, mediaUrl });

    try {
      await updateOrderStatus(formData);
      setNote("");
      setMediaUrl("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error("[OrderUpdateForm] Hata:", err);
      setError(err?.message || "Bilinmeyen bir hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Aşama</label>
        <select 
          value={status} 
          onChange={(e) => setStatus(e.target.value)}
          className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.step < (STATUS_OPTIONS.find(s => s.value === currentStatus)?.step ?? 0)}
            >
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Not (Müşteri Görebilir)</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Müşteriye aşama ile ilgili bilgi verin..."
          className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none resize-none"
          rows={3}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-2">Atölye Fotoğrafı Ekle (Opsiyonel)</label>
        <label className="border-2 border-dashed border-border rounded-xl p-4 text-center bg-black/20 hover:bg-black/40 transition-colors cursor-pointer block relative overflow-hidden">
          <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={isUploading || isSubmitting} />
          {isUploading ? (
            <div className="flex flex-col items-center justify-center py-2">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mb-2"></div>
              <p className="text-xs text-primary">Yükleniyor...</p>
            </div>
          ) : mediaUrl ? (
            <div className="flex flex-col items-center justify-center">
              <img src={mediaUrl} alt="Uploaded preview" className="h-20 object-contain mb-2 rounded-lg" />
              <p className="text-xs text-green-400 font-medium">Değiştirmek için tıklayın</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-2">
              <UploadCloud className="w-6 h-6 text-gray-500 mx-auto mb-2" />
              <p className="text-xs text-gray-400">Görsel seçin</p>
            </div>
          )}
        </label>
      </div>

      {error && (
        <div className="bg-destructive/20 border border-destructive/40 text-destructive text-sm px-4 py-3 rounded-lg">
          <p className="font-semibold mb-1">Hata Detayı:</p>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="bg-green-500/20 border border-green-500/40 text-green-400 text-sm px-4 py-3 rounded-lg">
          Durum başarıyla güncellendi!
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting || isUploading}
        className="w-full bg-white text-black font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Güncelle"}
      </button>
    </form>
  );
}

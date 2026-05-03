"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, UploadCloud, Armchair, Refrigerator, Briefcase, PlusCircle } from "lucide-react";
import { createRequest } from "@/app/actions/requests";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";

const categories = [
  { id: "Mutfak Dolabı", icon: <Refrigerator className="w-6 h-6 mb-2" /> },
  { id: "Yemek Masası", icon: <Armchair className="w-6 h-6 mb-2" /> },
  { id: "Gardırop", icon: <PlusCircle className="w-6 h-6 mb-2" /> },
  { id: "Ofis / Kurumsal", icon: <Briefcase className="w-6 h-6 mb-2" /> },
  { id: "Diğer", icon: <PlusCircle className="w-6 h-6 mb-2" /> },
];

export default function NewRequestWizard() {
  const [step, setStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const nextStep = () => setStep((s) => Math.min(s + 1, 4));
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    setTimeout(() => nextStep(), 300);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const supabase = createClient();
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `requests/${fileName}`;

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

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0,
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 50 : -50,
      opacity: 0,
    }),
  };

  return (
    <div className="min-h-screen bg-background text-foreground pt-20 px-4 md:px-0 flex flex-col">
      <div className="container mx-auto max-w-3xl flex-1 flex flex-col py-10">
        
        {/* Header & Progress */}
        <div className="mb-10">
          <Link href="/dashboard" className="text-gray-400 hover:text-white flex items-center gap-2 text-sm mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Panale Dön
          </Link>
          <div className="flex justify-between items-end mb-4">
            <h1 className="text-3xl font-bold text-white">Yeni Talep Oluştur</h1>
            <span className="text-primary font-medium text-sm">Adım {step} / 4</span>
          </div>
          <div className="w-full bg-border rounded-full h-1.5">
            <div 
              className="bg-primary h-1.5 rounded-full transition-all duration-500 ease-out" 
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        <form action={createRequest} className="flex-1 flex flex-col">
          {/* Hidden inputs to keep state across steps in the form data */}
          <input type="hidden" name="category" value={selectedCategory} />
          <input type="hidden" name="media_url" value={mediaUrl} />
          
          <div className="relative flex-1">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute w-full"
              >
                <h2 className="text-xl font-semibold mb-6 text-white">Ne ürettirmek istiyorsunuz?</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.id)}
                      className={`flex flex-col items-center justify-center p-6 rounded-2xl border transition-all ${
                        selectedCategory === cat.id 
                          ? "bg-primary/20 border-primary text-primary shadow-[0_0_15px_rgba(203,165,87,0.3)]" 
                          : "bg-card border-border text-gray-400 hover:border-gray-500 hover:text-white"
                      }`}
                    >
                      {cat.icon}
                      <span className="font-medium text-sm text-center">{cat.id}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                className="absolute w-full space-y-6"
              >
                <h2 className="text-xl font-semibold mb-2 text-white">Teknik Detaylar</h2>
                <p className="text-gray-400 text-sm mb-6">Ölçü ve malzeme tercihleriniz, üreticilerin doğru teklif vermesi için çok önemlidir.</p>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Yaklaşık Ölçüler (G x Y x D)</label>
                  <input
                    name="dimensions"
                    type="text"
                    className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
                    placeholder="Örn: 200cm x 75cm x 90cm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Malzeme Tercihi</label>
                  <input
                    name="material_preference"
                    type="text"
                    className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
                    placeholder="Örn: Masif Meşe, MDFLam, Ceviz Kaplama vb."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Referans Fotoğraf (Opsiyonel)</label>
                  <label className="border-2 border-dashed border-border rounded-xl p-8 text-center bg-black/20 hover:bg-black/40 transition-colors cursor-pointer block relative overflow-hidden">
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={isUploading} />
                    {isUploading ? (
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
                        <p className="text-sm text-primary">Yükleniyor...</p>
                      </div>
                    ) : mediaUrl ? (
                      <div className="flex flex-col items-center justify-center">
                        <img src={mediaUrl} alt="Uploaded preview" className="h-32 object-contain mb-3 rounded-lg" />
                        <p className="text-sm text-green-400 font-medium">Görsel başarıyla yüklendi! (Değiştirmek için tıklayın)</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <UploadCloud className="w-8 h-8 text-gray-500 mx-auto mb-3" />
                        <p className="text-sm text-gray-400">Görsel yüklemek için tıklayın veya sürükleyin</p>
                      </div>
                    )}
                  </label>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                className="absolute w-full space-y-6"
              >
                <h2 className="text-xl font-semibold mb-2 text-white">Bütçe ve Zamanlama</h2>
                <p className="text-gray-400 text-sm mb-6">Beklentilerinize uygun üreticilerle eşleşmek için tahmini bir aralık belirleyin.</p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Minimum Bütçe (TL)</label>
                    <input
                      name="budget_min"
                      type="number"
                      className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
                      placeholder="10000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Maksimum Bütçe (TL)</label>
                    <input
                      name="budget_max"
                      type="number"
                      className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none"
                      placeholder="25000"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Hedeflenen Teslim Tarihi</label>
                  <input
                    name="target_date"
                    type="date"
                    className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none [color-scheme:dark]"
                  />
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                className="absolute w-full space-y-6"
              >
                <h2 className="text-xl font-semibold mb-2 text-white">Talebinizin Hikayesi</h2>
                <p className="text-gray-400 text-sm mb-6">Ne yaptırmak istediğinizi net bir başlık ve detaylı bir açıklama ile üreticilere anlatın.</p>
                
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Talep Başlığı</label>
                  <input
                    name="title"
                    type="text"
                    required
                    className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none font-medium text-lg"
                    placeholder="Örn: Masif Meşe Kütük Masa Yapımı"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Detaylı Açıklama</label>
                  <textarea
                    name="description"
                    required
                    rows={6}
                    className="w-full bg-black/50 border border-border rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-primary/50 outline-none resize-none"
                    placeholder="Ürünün nerede kullanılacağı, ayak yapısı, boya türü gibi tüm beklentilerinizi buraya yazabilirsiniz..."
                  />
                </div>
                
                <div className="bg-primary/10 border border-primary/20 rounded-xl p-5 flex gap-4 items-start mt-4">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-sm text-gray-300 leading-relaxed">
                    Talebinizi yayınladıktan sonra doğrulanmış üreticilerden teklifler gelmeye başlayacaktır. 
                    Gelen teklifleri karşılaştırabilir ve size en uygun olanı seçerek %100 güvenli Escrow ödemesiyle üretime başlatabilirsiniz.
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-12 pt-6 border-t border-border">
            {step > 1 ? (
              <button
                type="button"
                onClick={prevStep}
                className="px-6 py-3 rounded-lg font-medium text-white hover:bg-white/5 transition-colors border border-transparent"
              >
                Geri Dön
              </button>
            ) : (
              <div /> // Placeholder for layout
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={nextStep}
                disabled={step === 1 && !selectedCategory}
                className="px-8 py-3 bg-white text-black rounded-lg font-semibold hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                Sonraki Adım <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                className="px-8 py-3 bg-primary text-primary-foreground rounded-lg font-bold hover:brightness-110 transition-colors flex items-center gap-2 shadow-[0_0_20px_rgba(203,165,87,0.4)]"
              >
                Talebi Yayınla <Check className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

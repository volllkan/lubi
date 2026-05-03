import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export default function CategoriesPage() {
  const categories = [
    { title: "Mutfak Dolabı", img: "/images/kitchen_cabinet_1777475755255.png", desc: "Özel ölçü mutfak dolapları, adalar ve kiler sistemleri." },
    { title: "Özel Mobilya", img: "/images/hero_furniture_1777475739111.png", desc: "Masa, yatak odası takımları, TV üniteleri ve fazlası." },
    { title: "Ofis & Kurumsal", img: "/images/office_desk_1777475771197.png", desc: "Yönetici masaları, toplantı odaları ve kurumsal alanlar." },
    { title: "Gardırop / Giyinme Odası", img: "/images/kitchen_cabinet_1777475755255.png", desc: "Duvara tam oturan sürgülü veya kapaklı dolap sistemleri." },
    { title: "Banyo Mobilyaları", img: "/images/hero_furniture_1777475739111.png", desc: "Neme dayanıklı, özel tasarım banyo dolapları." },
    { title: "Mağaza & Dekorasyon", img: "/images/office_desk_1777475771197.png", desc: "Mağaza vitrinleri, stantlar ve özel ticari dekorasyonlar." },
  ];

  return (
    <div className="min-h-screen bg-background pt-32 pb-20">
      <div className="container mx-auto px-6 md:px-12">
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">Tüm Kategoriler</h1>
        <p className="text-gray-400 max-w-2xl mb-12 text-lg">
          İhtiyacınıza uygun mobilya kategorisini seçin, yüzlerce doğrulanmış üreticimizden hemen fiyat teklifleri almaya başlayın.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((cat, i) => (
             <Link href={`/requests/new?category=${encodeURIComponent(cat.title)}`} key={i} className="group relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer border border-border">
              <Image 
                src={cat.img}
                alt={cat.title}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 w-full">
                <h3 className="text-2xl font-bold text-white mb-2">{cat.title}</h3>
                <p className="text-gray-300 text-sm opacity-80 mb-4">{cat.desc}</p>
                <span className="text-primary text-sm font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0">
                  Talep Oluştur <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

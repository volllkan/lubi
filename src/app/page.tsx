"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, PenTool, CheckCircle } from "lucide-react";
import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 z-0">
          <Image 
            src="/images/hero_furniture_1777475739111.png"
            alt="Premium Custom Furniture"
            fill
            className="object-cover opacity-40 scale-105"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/50 to-transparent" />
        </div>

        <div className="container relative z-10 mx-auto px-6 md:px-12">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass border-primary/30 text-primary mb-6 text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Türkiye'nin En Büyük Özel Üretim Ağı
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6 tracking-tight text-white">
              Hayalinizdeki Mobilyayı <br />
              <span className="text-gradient">Güvenle Ürettirin.</span>
            </h1>
            
            <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl leading-relaxed">
              Ölçünüzü verin, malzemenizi seçin. Yüzlerce doğrulanmış uzman atölyeden teklif alın. %100 Escrow güvencesi ile siparişiniz kapınıza gelsin.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/requests/new" className="bg-white text-black hover:bg-gray-200 px-8 py-4 rounded-full font-semibold text-lg flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95">
                Hemen Talep Oluştur
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="#how-it-works" className="glass hover:bg-white/10 px-8 py-4 rounded-full font-semibold text-lg text-white flex items-center justify-center transition-colors">
                Nasıl Çalışır?
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="border-y border-border/50 bg-card/50 py-8 backdrop-blur-sm">
        <div className="container mx-auto px-6 md:px-12 flex flex-wrap justify-between items-center gap-8 opacity-70">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-primary" />
            <div>
              <p className="font-semibold text-white">Güvenli Ödeme</p>
              <p className="text-sm text-gray-400">Escrow Sistemi</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-primary" />
            <div>
              <p className="font-semibold text-white">Onaylı Üreticiler</p>
              <p className="text-sm text-gray-400">Titiz KYC Süreci</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <PenTool className="w-8 h-8 text-primary" />
            <div>
              <p className="font-semibold text-white">Sınırsız Özelleştirme</p>
              <p className="text-sm text-gray-400">Sen tasarla, biz üretelim</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-6 md:px-12">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl md:text-5xl font-bold mb-4 text-white">Popüler Dikeyler</h2>
              <p className="text-gray-400 max-w-md">Sadece ev mobilyası değil, ofis ve mutfak projeleriniz için de en iyi ustalar burada.</p>
            </div>
            <Link href="/categories" className="text-primary hover:text-white hidden md:flex items-center gap-2 font-medium transition-colors">
              Tümünü Gör <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Category 1 */}
            <motion.div whileHover={{ y: -10 }} className="group relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer border border-border">
              <Image 
                src="/images/hero_furniture_1777475739111.png"
                alt="Özel Mobilya"
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 w-full">
                <h3 className="text-2xl font-bold text-white mb-2">Özel Mobilya</h3>
                <p className="text-gray-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-4 group-hover:translate-y-0">Masa, dolap, kitaplık ve daha fazlası.</p>
              </div>
            </motion.div>

            {/* Category 2 */}
            <motion.div whileHover={{ y: -10 }} className="group relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer border border-border">
              <Image 
                src="/images/kitchen_cabinet_1777475755255.png"
                alt="Mutfak Projeleri"
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 w-full">
                <h3 className="text-2xl font-bold text-white mb-2">Mutfak Projeleri</h3>
                <p className="text-gray-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-4 group-hover:translate-y-0">Özel ölçü mutfak dolapları ve adalar.</p>
              </div>
            </motion.div>

            {/* Category 3 */}
            <motion.div whileHover={{ y: -10 }} className="group relative rounded-2xl overflow-hidden aspect-[4/5] cursor-pointer border border-border">
              <Image 
                src="/images/office_desk_1777475771197.png"
                alt="Ofis & Kurumsal"
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 w-full">
                <h3 className="text-2xl font-bold text-white mb-2">Ofis & Kurumsal</h3>
                <p className="text-gray-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform translate-y-4 group-hover:translate-y-0">Yönetici masaları ve kurumsal çözümler.</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}

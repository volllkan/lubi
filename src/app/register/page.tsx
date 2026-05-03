"use client";

import Link from "next/link";
import { signup } from "@/app/actions/auth";
import { Mail, Lock, User, ArrowRight, Briefcase, Factory } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

export default function RegisterPage() {
  const [role, setRole] = useState<"customer" | "vendor">("customer");

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background pt-20 px-6 pb-20">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold tracking-tighter text-white mb-2">
            <div className="w-8 h-8 bg-primary rounded-sm flex items-center justify-center text-primary-foreground">
              L
            </div>
            Lumina
          </Link>
          <p className="text-gray-400">Yeni bir hesap oluşturun ve pazaryerine katılın.</p>
        </div>

        <div className="glass p-8 rounded-2xl shadow-2xl relative overflow-hidden">
          {/* Role Tabs */}
          <div className="flex p-1 bg-black/40 rounded-lg mb-8 relative">
            <motion.div
              className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] bg-white/10 rounded-md border border-white/10"
              animate={{ x: role === "customer" ? 0 : "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
            <button
              onClick={() => setRole("customer")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium z-10 transition-colors ${
                role === "customer" ? "text-white" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              <User className="w-4 h-4" />
              Müşteriyim
            </button>
            <button
              onClick={() => setRole("vendor")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium z-10 transition-colors ${
                role === "vendor" ? "text-white" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              <Factory className="w-4 h-4" />
              Üreticiyim
            </button>
          </div>

          <form action={signup} className="space-y-5">
            <input type="hidden" name="role" value={role} />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2" htmlFor="full_name">
                {role === "customer" ? "Ad Soyad" : "Yetkili Adı Soyadı"}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  {role === "customer" ? <User className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
                </div>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  required
                  className="w-full bg-black/50 border border-border rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-600"
                  placeholder={role === "customer" ? "Örn: Ahmet Yılmaz" : "Örn: Ahmet Yılmaz"}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2" htmlFor="email">
                E-posta Adresi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Mail className="h-5 w-5" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full bg-black/50 border border-border rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-600"
                  placeholder="isim@sirket.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2" htmlFor="password">
                Şifre
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={6}
                  className="w-full bg-black/50 border border-border rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-600"
                  placeholder="••••••••"
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">En az 6 karakter olmalıdır.</p>
            </div>

            {role === "vendor" && (
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-4">
                <p className="text-xs text-primary/80">
                  Kayıt olduktan sonra, üretici hesabınızın aktif olabilmesi için atölye ve vergi bilgilerinizi profilinizden tamamlamanız gerekecektir.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:brightness-110 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            >
              Kayıt Ol
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-400 border-t border-border/50 pt-6">
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className="text-white hover:underline font-medium">
              Giriş Yapın
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

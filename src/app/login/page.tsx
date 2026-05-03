import Link from "next/link";
import { login } from "@/app/actions/auth";
import { Mail, Lock, ArrowRight, AlertCircle } from "lucide-react";

export default async function LoginPage(props: { searchParams: Promise<{ message: string }> }) {
  const searchParams = await props.searchParams;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background pt-20 px-6">
      {/* Background Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold tracking-tighter text-white mb-2">
            <div className="w-8 h-8 bg-primary rounded-sm flex items-center justify-center text-primary-foreground">
              L
            </div>
            Lumina
          </Link>
          <p className="text-gray-400">Tekrar hoş geldiniz. Hesabınıza giriş yapın.</p>
        </div>

        <div className="glass p-8 rounded-2xl shadow-2xl relative overflow-hidden">
          {searchParams.message && (
            <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-lg mb-6 flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4" />
              {searchParams.message}
            </div>
          )}

          <form action={login} className="space-y-5">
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
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-300" htmlFor="password">
                  Şifre
                </label>
                <Link href="#" className="text-xs text-primary hover:underline">
                  Şifremi Unuttum
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="w-full bg-black/50 border border-border rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-gray-600"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-white text-black hover:bg-gray-200 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            >
              Giriş Yap
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-400 border-t border-border/50 pt-6">
            Hesabınız yok mu?{" "}
            <Link href="/register" className="text-primary hover:underline font-medium">
              Hemen Kayıt Olun
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

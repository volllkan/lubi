"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { motion } from "framer-motion";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) setIsScrolled(true);
      else setIsScrolled(false);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? "glass py-4" : "bg-transparent py-6"
      }`}
    >
      <div className="container mx-auto px-6 md:px-12 flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold tracking-tighter text-white flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-sm flex items-center justify-center text-primary-foreground">
            L
          </div>
          Lumina
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          <Link href="#" className="hover:text-white transition-colors">Nasıl Çalışır?</Link>
          <Link href="/categories" className="hover:text-white transition-colors">Kategoriler</Link>
          <Link href="/vendors" className="hover:text-white transition-colors">Üreticiler</Link>
          
          <div className="flex items-center gap-4 ml-4">
            <Link href="/login" className="text-white hover:text-primary transition-colors">
              Giriş Yap / Panelim
            </Link>
            <Link 
              href="/requests/new" 
              className="bg-white text-black px-5 py-2.5 rounded-full hover:bg-gray-200 transition-colors"
            >
              Talep Oluştur
            </Link>
          </div>
        </nav>

        {/* Mobile Toggle */}
        <button 
          className="md:hidden text-white"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-full left-0 w-full bg-card border-b border-border p-6 flex flex-col gap-4 shadow-2xl md:hidden"
        >
          <Link href="#" className="text-lg text-white">Nasıl Çalışır?</Link>
          <Link href="/categories" className="text-lg text-white">Kategoriler</Link>
          <Link href="/vendors" className="text-lg text-white">Üreticiler</Link>
          <hr className="border-border my-2" />
          <Link href="/login" className="text-lg text-white">Giriş Yap / Panelim</Link>
          <Link href="/requests/new" className="bg-primary text-primary-foreground p-3 rounded-md text-center font-medium">
            Talep Oluştur
          </Link>
        </motion.div>
      )}
    </header>
  );
}

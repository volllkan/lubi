-- FAZ 9 RLS YAMA: vendors okuma + order_updates yazma politikaları
-- Supabase SQL Editor'de çalıştırın.

-- ============================================================
-- 1. VENDORS tablosu: Herkese temel profil okuma izni
--    (Chat sayfasının müşteriler için çalışması için gerekli)
-- ============================================================

-- Eski genel politika varsa temizle
DROP POLICY IF EXISTS "Vendors are publicly viewable" ON public.vendors;
DROP POLICY IF EXISTS "Public can view vendor profiles" ON public.vendors;

-- Herkese okuma izni ver (authenticated users)
CREATE POLICY "Vendors are publicly viewable"
ON public.vendors FOR SELECT
USING (true);

-- Satıcılar kendi profillerini güncelleyebilir
DROP POLICY IF EXISTS "Vendors can update own profile" ON public.vendors;
CREATE POLICY "Vendors can update own profile"
ON public.vendors FOR UPDATE
USING (auth.uid() = profile_id);

-- ============================================================
-- 2. ORDER_UPDATES tablosu: Üretici ekleme/güncelleme izni
-- ============================================================

-- Mevcut politikaları temizle
DROP POLICY IF EXISTS "Vendors can insert order updates" ON public.order_updates;
DROP POLICY IF EXISTS "Users can view order updates" ON public.order_updates;
DROP POLICY IF EXISTS "Order updates are viewable by order participants" ON public.order_updates;

-- Herkes sipariş güncellemelerini görebilsin (müşteri + satıcı)
CREATE POLICY "Order updates are viewable by order participants"
ON public.order_updates FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    LEFT JOIN public.vendors v ON v.id = o.vendor_id
    WHERE o.id = order_updates.order_id
      AND (o.customer_id = auth.uid() OR v.profile_id = auth.uid())
  )
);

-- Sadece siparişin satıcısı güncelleme ekleyebilir
CREATE POLICY "Vendors can insert order updates"
ON public.order_updates FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.vendors v ON v.id = o.vendor_id
    WHERE o.id = order_id
      AND v.profile_id = auth.uid()
  )
);

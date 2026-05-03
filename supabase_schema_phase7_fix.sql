-- Faz 7.1: Bids (Teklifler) RLS Politikalarını Düzeltme
-- Önceki RLS politikalarında tablo adı çakışması olmaması için "EXISTS" yapısına geçiyoruz.
-- Bu kodu Supabase'de SQL Editor'e yapıştırıp çalıştırın.

-- Eski SELECT politikalarını siliyoruz (eğer varsa)
DROP POLICY IF EXISTS "Vendors can view own bids" ON public.bids;
DROP POLICY IF EXISTS "Customers can view bids on their requests" ON public.bids;
DROP POLICY IF EXISTS "Vendors can insert bids." ON public.bids;
DROP POLICY IF EXISTS "Vendors can delete own bids" ON public.bids;
DROP POLICY IF EXISTS "Customers can delete bids on their requests" ON public.bids;
DROP POLICY IF EXISTS "Customers can update bids on their requests" ON public.bids;

-- Yeni ve daha güvenilir SELECT politikaları
CREATE POLICY "Vendors can view own bids" 
ON public.bids FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.vendors v 
    WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()
  )
);

CREATE POLICY "Customers can view bids on their requests" 
ON public.bids FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.requests r 
    WHERE r.id = bids.request_id AND r.customer_id = auth.uid()
  )
);

-- INSERT politikası
CREATE POLICY "Vendors can insert bids" 
ON public.bids FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.vendors v 
    WHERE v.id = vendor_id AND v.profile_id = auth.uid()
  )
);

-- DELETE politikaları
CREATE POLICY "Vendors can delete own bids" 
ON public.bids FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.vendors v 
    WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()
  )
);

CREATE POLICY "Customers can delete bids on their requests" 
ON public.bids FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.requests r 
    WHERE r.id = bids.request_id AND r.customer_id = auth.uid()
  )
);

-- Faz 7: Teklifleri (Bids) Silme ve Reddetme Politikaları
-- Bu kodu Supabase dashboard'unda "SQL Editor" sekmesine yapıştırıp çalıştırın (RUN).

-- 1. Satıcıların kendi tekliflerini silebilmesi için DELETE politikası
CREATE POLICY "Vendors can delete own bids" 
ON public.bids 
FOR DELETE 
USING (
  auth.uid() IN (SELECT profile_id FROM public.vendors WHERE id = vendor_id)
);

-- 2. Müşterilerin kendilerine gelen teklifleri reddedebilmesi (silebilmesi) için DELETE politikası
CREATE POLICY "Customers can delete bids on their requests" 
ON public.bids 
FOR DELETE 
USING (
  auth.uid() IN (SELECT customer_id FROM public.requests WHERE id = request_id)
);

-- (Opsiyonel) Eğer teklifleri silmek yerine statüsünü 'rejected' yapmak isterseniz UPDATE politikası:
CREATE POLICY "Customers can update bids on their requests" 
ON public.bids 
FOR UPDATE 
USING (
  auth.uid() IN (SELECT customer_id FROM public.requests WHERE id = request_id)
);

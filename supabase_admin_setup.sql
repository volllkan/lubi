-- Admin rolü için Supabase SQL
-- Bir kullanıcıyı admin yapmak için e-posta adresini değiştirin

UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'admin@example.com';  -- kendi e-postanızı girin

-- Admin paneli için RLS — admin her şeyi görebilir
-- (Bu politikalar supabase_complete.sql'e eklenecek)

-- Disputes için admin erişimi
DROP POLICY IF EXISTS "Admins can view all disputes" ON public.disputes;
CREATE POLICY "Admins can view all disputes" ON public.disputes FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Orders için admin erişimi  
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
CREATE POLICY "Admins can view all orders" ON public.orders FOR ALL
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

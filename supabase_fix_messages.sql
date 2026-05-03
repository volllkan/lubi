-- ACIL DÜZELTME: Messages tablosu ve RLS Politikaları
-- Bu kodu Supabase SQL Editor'e yapıştırıp çalıştırın.
-- Mevcut tablo varsa önce düşürülür, yoksa direkt oluşturulur.

-- 1. Eski tabloyu temizle (varsa)
DROP TABLE IF EXISTS public.messages CASCADE;

-- 2. Messages tablosunu doğru şemayla oluştur
CREATE TABLE public.messages (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    request_id  UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    content     TEXT NOT NULL,
    is_read     BOOLEAN DEFAULT FALSE NOT NULL,
    read_at     TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. RLS aktif et
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- 4. RLS Politikaları
-- Kullanıcılar kendi gönderdikleri veya aldıkları mesajları görebilir
CREATE POLICY "Users can view their own messages"
ON public.messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Kullanıcılar mesaj gönderebilir
CREATE POLICY "Users can insert messages"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Kullanıcılar kendi aldıkları mesajları okundu olarak işaretleyebilir
CREATE POLICY "Users can update read status of received messages"
ON public.messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- 5. Realtime yayınına ekle (mesajları anlık almak için)
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

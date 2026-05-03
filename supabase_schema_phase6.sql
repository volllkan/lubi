-- Faz 6: Mega Güncelleme Veritabanı Eklentileri
-- Bu kodu Supabase dashboard'unda "SQL Editor" sekmesine yapıştırıp çalıştırın (RUN).

-- 1. Mesajlar Tablosu (Canlı sohbet için)
CREATE TABLE public.messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    request_id UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Mesajlar tablosu RLS Politikaları
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own messages" ON public.messages
FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can insert messages" ON public.messages
FOR INSERT WITH CHECK (auth.uid() = sender_id);


-- 2. Storage Bucket (Resim yükleme için)
-- public_media adında herkese açık bir bucket oluşturur
INSERT INTO storage.buckets (id, name, public) 
VALUES ('public_media', 'public_media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Politikaları
-- Herkes resimleri görebilir
CREATE POLICY "Public media is viewable by everyone" ON storage.objects
FOR SELECT USING (bucket_id = 'public_media');

-- Sadece giriş yapmış (authenticated) kullanıcılar resim yükleyebilir
CREATE POLICY "Authenticated users can upload public media" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'public_media' AND auth.role() = 'authenticated');

-- Sadece kendi yüklediği resimleri güncelleyebilir veya silebilir
CREATE POLICY "Users can update their own public media" ON storage.objects
FOR UPDATE USING (bucket_id = 'public_media' AND auth.uid() = owner);

CREATE POLICY "Users can delete their own public media" ON storage.objects
FOR DELETE USING (bucket_id = 'public_media' AND auth.uid() = owner);

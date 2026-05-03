-- Faz 8: Mesajlar Tablosu Gerçek Zamanlı (Realtime) Etkinleştirme
-- Bu kodu Supabase'de SQL Editor'e yapıştırıp çalıştırın (RUN).

-- Supabase'in "supabase_realtime" yayınına (publication) `messages` tablosunu ekliyoruz.
-- Bu sayede client tarafında `postgres_changes` ile yeni mesajları anlık dinleyebileceğiz.
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

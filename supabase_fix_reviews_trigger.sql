-- ================================================================
-- REVIEWS TRIGGER NÜKLEER DÜZELTME
-- pg_trigger'dan tüm trigger'ları bulur ve düşürür.
-- Supabase SQL Editor'e yapıştırın ve RUN edin.
-- ================================================================

-- ADIM 1: reviews tablosundaki TÜM trigger'ları pg_trigger'dan bul ve düşür
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tgname
    FROM pg_trigger t
    JOIN pg_class c ON t.tgrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    WHERE c.relname = 'reviews'
      AND n.nspname = 'public'
      AND NOT t.tgisinternal
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.reviews CASCADE', r.tgname);
    RAISE NOTICE 'Silindi: %', r.tgname;
  END LOOP;
END $$;

-- ADIM 2: updated_at kolonu ekle
ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now());

UPDATE public.reviews SET updated_at = created_at WHERE updated_at IS NULL;

-- ADIM 3: Sadece vendor rating trigger'ı yeniden kur
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendors SET
    rating = (
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM public.reviews
      WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id)
        AND is_visible = true
    ),
    review_count = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id)
        AND is_visible = true
    )
  WHERE id = COALESCE(NEW.vendor_id, OLD.vendor_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER after_review_change
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION update_vendor_rating();

-- ADIM 4: Sonucu kontrol et — hangi trigger'lar kaldı?
SELECT tgname, tgenabled
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE c.relname = 'reviews' AND n.nspname = 'public' AND NOT t.tgisinternal;

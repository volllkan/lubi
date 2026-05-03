-- FAZ 9: Değerlendirme / Puan Sistemi
-- Supabase SQL Editor'de çalıştırın.

CREATE TABLE public.reviews (
  id                   UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id             UUID REFERENCES public.orders(id) UNIQUE NOT NULL,
  reviewer_id          UUID REFERENCES public.profiles(id) NOT NULL,
  vendor_id            UUID REFERENCES public.vendors(id) NOT NULL,
  rating               SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title                TEXT,
  body                 TEXT,
  quality_score        SMALLINT CHECK (quality_score BETWEEN 1 AND 5),
  delivery_score       SMALLINT CHECK (delivery_score BETWEEN 1 AND 5),
  communication_score  SMALLINT CHECK (communication_score BETWEEN 1 AND 5),
  is_visible           BOOLEAN DEFAULT TRUE NOT NULL,
  created_at           TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews are publicly viewable"
ON public.reviews FOR SELECT
USING (is_visible = true);

CREATE POLICY "Customers can create reviews for delivered orders"
ON public.reviews FOR INSERT
WITH CHECK (auth.uid() = reviewer_id);

-- DB Trigger: Yorum eklenince/değişince vendor rating otomatik güncellenir
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendors
  SET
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

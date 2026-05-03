-- ================================================================
-- LUMINA MASTER FIX SQL
-- Tüm tablolar ve RLS politikaları — güvenle çalıştırılabilir.
-- "Zaten var" hataları vermez. Supabase SQL Editor'de RUN edin.
-- ================================================================


-- ----------------------------------------------------------------
-- 1. ENUM TİPLERİ (zaten varsa atla)
-- ----------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE notification_type AS ENUM (
    'new_bid','bid_accepted','bid_rejected','new_message',
    'order_status_update','dispute_opened','dispute_resolved','review_received'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE dispute_status AS ENUM ('open','reviewing','resolved','rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE resolution_type AS ENUM ('full_refund','partial_refund','release_payment','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ----------------------------------------------------------------
-- 2. NOTIFICATIONS TABLOSU
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id         UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type       notification_type NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT,
  link       TEXT,
  is_read    BOOLEAN DEFAULT FALSE NOT NULL,
  metadata   JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user
  ON public.notifications(user_id, is_read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications"   ON public.notifications;
DROP POLICY IF EXISTS "System can insert notifications"    ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- Realtime (zaten ekliyse hata vermez)
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN others THEN NULL; END $$;


-- ----------------------------------------------------------------
-- 3. REVIEWS TABLOSU
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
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
  created_at           TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reviews are publicly viewable"                  ON public.reviews;
DROP POLICY IF EXISTS "Customers can create reviews for delivered orders" ON public.reviews;

CREATE POLICY "Reviews are publicly viewable"
  ON public.reviews FOR SELECT USING (is_visible = true);
CREATE POLICY "Customers can create reviews for delivered orders"
  ON public.reviews FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- Vendor rating otomatik güncelleme trigger
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendors
  SET
    rating = (
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM public.reviews
      WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = true
    ),
    review_count = (
      SELECT COUNT(*)
      FROM public.reviews
      WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = true
    )
  WHERE id = COALESCE(NEW.vendor_id, OLD.vendor_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS after_review_change ON public.reviews;
CREATE TRIGGER after_review_change
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION update_vendor_rating();


-- ----------------------------------------------------------------
-- 4. DISPUTES TABLOSU
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.disputes (
  id               UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id         UUID REFERENCES public.orders(id) NOT NULL,
  opened_by        UUID REFERENCES public.profiles(id) NOT NULL,
  reason           TEXT NOT NULL,
  description      TEXT,
  evidence_urls    TEXT[],
  status           dispute_status DEFAULT 'open' NOT NULL,
  resolution       resolution_type,
  resolution_note  TEXT,
  refund_amount    DECIMAL(12,2),
  admin_id         UUID REFERENCES public.profiles(id),
  resolved_at      TIMESTAMP WITH TIME ZONE,
  created_at       TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view disputes on their orders" ON public.disputes;
DROP POLICY IF EXISTS "Users can open disputes on their orders" ON public.disputes;

CREATE POLICY "Users can view disputes on their orders"
  ON public.disputes FOR SELECT
  USING (
    auth.uid() = opened_by
    OR auth.uid() IN (
      SELECT customer_id FROM public.orders WHERE id = order_id
      UNION
      SELECT v.profile_id FROM public.orders o
        JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
    )
  );

CREATE POLICY "Users can open disputes on their orders"
  ON public.disputes FOR INSERT
  WITH CHECK (
    auth.uid() = opened_by
    AND auth.uid() IN (
      SELECT customer_id FROM public.orders WHERE id = order_id
      UNION
      SELECT v.profile_id FROM public.orders o
        JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
    )
  );


-- ----------------------------------------------------------------
-- 5. BIDS RLS POLİTİKALARI (temiz kurulum)
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Vendors can view own bids"             ON public.bids;
DROP POLICY IF EXISTS "Customers can view bids on their requests" ON public.bids;
DROP POLICY IF EXISTS "Vendors can insert bids."              ON public.bids;
DROP POLICY IF EXISTS "Vendors can insert bids"               ON public.bids;
DROP POLICY IF EXISTS "Vendors can delete own bids"           ON public.bids;
DROP POLICY IF EXISTS "Customers can delete bids on their requests" ON public.bids;
DROP POLICY IF EXISTS "Customers can update bids on their requests" ON public.bids;
DROP POLICY IF EXISTS "Vendors can update own bids"           ON public.bids;

CREATE POLICY "Vendors can view own bids"
  ON public.bids FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()
  ));

CREATE POLICY "Customers can view bids on their requests"
  ON public.bids FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.requests r WHERE r.id = bids.request_id AND r.customer_id = auth.uid()
  ));

CREATE POLICY "Vendors can insert bids"
  ON public.bids FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.vendors v WHERE v.id = vendor_id AND v.profile_id = auth.uid()
  ));

CREATE POLICY "Vendors can update own bids"
  ON public.bids FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()
  ));

CREATE POLICY "Vendors can delete own bids"
  ON public.bids FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()
  ));

CREATE POLICY "Customers can delete bids on their requests"
  ON public.bids FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.requests r WHERE r.id = bids.request_id AND r.customer_id = auth.uid()
  ));


-- ----------------------------------------------------------------
-- 6. VENDORS TABLOSU — Herkese okuma izni (chat + profile sayfaları)
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Vendors are publicly viewable"   ON public.vendors;
DROP POLICY IF EXISTS "Public can view vendor profiles" ON public.vendors;
DROP POLICY IF EXISTS "Vendors can update own profile"  ON public.vendors;

CREATE POLICY "Vendors are publicly viewable"
  ON public.vendors FOR SELECT USING (true);

CREATE POLICY "Vendors can update own profile"
  ON public.vendors FOR UPDATE USING (auth.uid() = profile_id);


-- ----------------------------------------------------------------
-- 7. ORDER_UPDATES TABLOSU — Satıcı yazma + Taraflar okuma
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_updates (
  id         UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  order_id   UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  status     TEXT NOT NULL,
  note       TEXT,
  media_url  TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.order_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Order updates are viewable by order participants" ON public.order_updates;
DROP POLICY IF EXISTS "Vendors can insert order updates"                 ON public.order_updates;
DROP POLICY IF EXISTS "Users can view order updates"                     ON public.order_updates;

-- Müşteri ve satıcı okuyabilir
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

-- Sadece siparişin satıcısı yazabilir
CREATE POLICY "Vendors can insert order updates"
  ON public.order_updates FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.vendors v ON v.id = o.vendor_id
      WHERE o.id = order_id AND v.profile_id = auth.uid()
    )
  );


-- ----------------------------------------------------------------
-- 8. MESSAGES TABLOSU — Eksik kolonu tamamla veya tabloyu sıfırla
-- ----------------------------------------------------------------
-- 'content' kolonu yoksa ekle (zaten varsa hata vermez)
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS content TEXT;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;

-- RLS politikaları
DROP POLICY IF EXISTS "Users can view their own messages"                   ON public.messages;
DROP POLICY IF EXISTS "Users can insert messages"                           ON public.messages;
DROP POLICY IF EXISTS "Users can update read status of received messages"   ON public.messages;

CREATE POLICY "Users can view their own messages"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can insert messages"
  ON public.messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update read status of received messages"
  ON public.messages FOR UPDATE
  USING (auth.uid() = receiver_id);

-- Realtime
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN others THEN NULL; END $$;

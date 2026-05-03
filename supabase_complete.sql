-- ================================================================
-- LUMINA â€” TAM VERÄ°TABANI ÅEMASI (TEK DOSYA)
-- SÃ¼rÃ¼m: 1.0 â€” TÃ¼m fazlar birleÅŸtirildi
--
-- Bu dosyayÄ± Supabase SQL Editor'e yapÄ±ÅŸtÄ±rÄ±p RUN edin.
-- Daha Ã¶nce hangi SQL dosyalarÄ±nÄ± Ã§alÄ±ÅŸtÄ±rdÄ±ÄŸÄ±nÄ±zÄ±n Ã¶nemi yok â€”
-- her ÅŸey IF NOT EXISTS / DROP IF EXISTS ile idempotent yazÄ±ldÄ±.
-- ================================================================

-- ----------------------------------------------------------------
-- 0. UZANTILAR
-- ----------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------
-- 1. ENUM TÄ°PLERÄ°
-- ----------------------------------------------------------------
DO $$ BEGIN CREATE TYPE user_role       AS ENUM ('customer','vendor','admin');         EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE request_status  AS ENUM ('open','awarded','closed','cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE bid_status      AS ENUM ('pending','accepted','rejected','withdrawn'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE order_status    AS ENUM ('pending','not_started','cutting','painting','shipped','delivered','cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE escrow_status   AS ENUM ('held','released','refunded');        EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE notification_type AS ENUM ('new_bid','bid_accepted','bid_rejected','new_message','order_status_update','dispute_opened','dispute_resolved','review_received'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE dispute_status  AS ENUM ('open','reviewing','resolved','rejected'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE resolution_type AS ENUM ('full_refund','partial_refund','release_payment','cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------
-- 2. TABLOLAR
-- ----------------------------------------------------------------

-- KullanÄ±cÄ± profilleri (Supabase Auth ile senkronize)
CREATE TABLE IF NOT EXISTS public.profiles (
    id          UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name   TEXT,
    email       TEXT UNIQUE NOT NULL,
    phone       TEXT,
    role        user_role DEFAULT 'customer' NOT NULL,
    avatar_url  TEXT,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Ãœretici / AtÃ¶lye profilleri
CREATE TABLE IF NOT EXISTS public.vendors (
    id            UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    profile_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    company_name  TEXT NOT NULL,
    tax_no        TEXT,
    tax_office    TEXT,
    address       TEXT,
    city          TEXT,
    bio           TEXT,
    is_verified   BOOLEAN DEFAULT FALSE NOT NULL,
    rating        DECIMAL(3,2) DEFAULT 0.0,
    review_count  INTEGER DEFAULT 0,
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- MÃ¼ÅŸteri Talepleri (RFP)
CREATE TABLE IF NOT EXISTS public.requests (
    id                   UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    customer_id          UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title                TEXT NOT NULL,
    category             TEXT NOT NULL,
    description          TEXT NOT NULL,
    dimensions           TEXT,
    material_preference  TEXT,
    budget_min           DECIMAL(12,2),
    budget_max           DECIMAL(12,2),
    target_date          DATE,
    status               request_status DEFAULT 'open' NOT NULL,
    created_at           TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at           TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Talep referans gÃ¶rselleri
CREATE TABLE IF NOT EXISTS public.request_media (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id  UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    media_url   TEXT NOT NULL,
    media_type  TEXT DEFAULT 'image',
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Teklifler
CREATE TABLE IF NOT EXISTS public.bids (
    id                UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id        UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    vendor_id         UUID REFERENCES public.vendors(id) ON DELETE CASCADE NOT NULL,
    price             DECIMAL(12,2) NOT NULL,
    production_days   INTEGER NOT NULL,
    shipping_included BOOLEAN DEFAULT FALSE NOT NULL,
    warranty_months   INTEGER DEFAULT 0,
    notes             TEXT,
    status            bid_status DEFAULT 'pending' NOT NULL,
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    UNIQUE(request_id, vendor_id)
);

-- SipariÅŸler
CREATE TABLE IF NOT EXISTS public.orders (
    id                UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id        UUID REFERENCES public.requests(id) NOT NULL,
    bid_id            UUID REFERENCES public.bids(id) NOT NULL,
    customer_id       UUID REFERENCES public.profiles(id) NOT NULL,
    vendor_id         UUID REFERENCES public.vendors(id) NOT NULL,
    total_amount      DECIMAL(12,2) NOT NULL,
    escrow_status     escrow_status DEFAULT 'held' NOT NULL,
    production_status order_status DEFAULT 'pending' NOT NULL,
    shipping_address  TEXT,
    tracking_no       TEXT,
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL,
    updated_at        TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Ãœretim aÅŸamasÄ± gÃ¼ncellemeleri
CREATE TABLE IF NOT EXISTS public.order_updates (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id    UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
    status      TEXT NOT NULL,
    note        TEXT,
    media_url   TEXT,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Eski order_updates tablosunda status kolonu order_status enum ise TEXT'e dÃ¶nÃ¼ÅŸtÃ¼r
DO $$ BEGIN
  ALTER TABLE public.order_updates ALTER COLUMN status TYPE TEXT;
EXCEPTION WHEN others THEN NULL; END $$;

ALTER TABLE public.order_updates ADD COLUMN IF NOT EXISTS note      TEXT;
ALTER TABLE public.order_updates ADD COLUMN IF NOT EXISTS media_url TEXT;

-- MesajlaÅŸma
CREATE TABLE IF NOT EXISTS public.messages (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    sender_id   UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    request_id  UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    content     TEXT NOT NULL,
    is_read     BOOLEAN DEFAULT FALSE NOT NULL,
    read_at     TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);

-- Eksik kolon gÃ¼venlik eklemesi (eski messages tablosu varsa)
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS content  TEXT;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS is_read  BOOLEAN DEFAULT FALSE;
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS read_at  TIMESTAMP WITH TIME ZONE;

-- Bildirimler
CREATE TABLE IF NOT EXISTS public.notifications (
    id          UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    type        notification_type NOT NULL,
    title       TEXT NOT NULL,
    body        TEXT,
    link        TEXT,
    is_read     BOOLEAN DEFAULT FALSE NOT NULL,
    metadata    JSONB,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now()) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user
    ON public.notifications(user_id, is_read, created_at DESC);

-- DeÄŸerlendirmeler (Reviews)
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

-- Eksik kolon gÃ¼venlik eklemesi (eski reviews tablosu varsa TÃœM kolonlarÄ± tamamla)
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS reviewer_id          UUID REFERENCES public.profiles(id);
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS customer_id          UUID REFERENCES public.profiles(id);
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS vendor_id            UUID REFERENCES public.vendors(id);
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS rating               SMALLINT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS title                TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS body                 TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS quality_score        SMALLINT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS delivery_score       SMALLINT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS communication_score  SMALLINT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS is_visible           BOOLEAN DEFAULT TRUE;
-- Null gelebilecek satÄ±rlar iÃ§in varsayÄ±lan ata (is_visible = true)
UPDATE public.reviews SET is_visible = true WHERE is_visible IS NULL;

-- AnlaÅŸmazlÄ±klar (Disputes)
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

-- ----------------------------------------------------------------
-- 3. RLS AKTÄ°FLEÅTÄ°RME
-- ----------------------------------------------------------------
ALTER TABLE public.profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_media  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_updates  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes       ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------
-- 4. RLS POLÄ°TÄ°KALARI â€” PROFILES
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile."       ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile."             ON public.profiles;

CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile."       ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile."             ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- ----------------------------------------------------------------
-- 5. RLS POLÄ°TÄ°KALARI â€” VENDORS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Vendors are viewable by everyone."     ON public.vendors;
DROP POLICY IF EXISTS "Vendors are publicly viewable"         ON public.vendors;
DROP POLICY IF EXISTS "Public can view vendor profiles"       ON public.vendors;
DROP POLICY IF EXISTS "Users can insert vendor profile."      ON public.vendors;
DROP POLICY IF EXISTS "Vendors can update own profile."       ON public.vendors;
DROP POLICY IF EXISTS "Vendors can update own profile"        ON public.vendors;

CREATE POLICY "Vendors are viewable by everyone."    ON public.vendors FOR SELECT USING (true);
CREATE POLICY "Users can insert vendor profile."     ON public.vendors FOR INSERT WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Vendors can update own profile."      ON public.vendors FOR UPDATE USING (auth.uid() = profile_id);

-- ----------------------------------------------------------------
-- 6. RLS POLÄ°TÄ°KALARI â€” REQUESTS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Requests viewable by everyone."   ON public.requests;
DROP POLICY IF EXISTS "Customers can insert requests."   ON public.requests;
DROP POLICY IF EXISTS "Customers can update own requests." ON public.requests;

CREATE POLICY "Requests viewable by everyone."      ON public.requests FOR SELECT USING (true);
CREATE POLICY "Customers can insert requests."      ON public.requests FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Customers can update own requests."  ON public.requests FOR UPDATE USING (auth.uid() = customer_id);

-- ----------------------------------------------------------------
-- 7. RLS POLÄ°TÄ°KALARI â€” REQUEST_MEDIA
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Request media is publicly viewable"            ON public.request_media;
DROP POLICY IF EXISTS "Customers can upload media for their requests" ON public.request_media;

CREATE POLICY "Request media is publicly viewable"            ON public.request_media FOR SELECT USING (true);
CREATE POLICY "Customers can upload media for their requests" ON public.request_media FOR INSERT
    WITH CHECK (auth.uid() IN (SELECT customer_id FROM public.requests WHERE id = request_id));

-- ----------------------------------------------------------------
-- 8. RLS POLÄ°TÄ°KALARI â€” BIDS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Vendors can view own bids"                    ON public.bids;
DROP POLICY IF EXISTS "Customers can view bids on their requests"    ON public.bids;
DROP POLICY IF EXISTS "Vendors can insert bids."                     ON public.bids;
DROP POLICY IF EXISTS "Vendors can insert bids"                      ON public.bids;
DROP POLICY IF EXISTS "Vendors can update own bids"                  ON public.bids;
DROP POLICY IF EXISTS "Vendors can delete own bids"                  ON public.bids;
DROP POLICY IF EXISTS "Customers can delete bids on their requests"  ON public.bids;
DROP POLICY IF EXISTS "Customers can update bids on their requests"  ON public.bids;

CREATE POLICY "Vendors can view own bids"
    ON public.bids FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()));

CREATE POLICY "Customers can view bids on their requests"
    ON public.bids FOR SELECT USING (EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = bids.request_id AND r.customer_id = auth.uid()));

CREATE POLICY "Vendors can insert bids"
    ON public.bids FOR INSERT WITH CHECK (EXISTS (
        SELECT 1 FROM public.vendors v WHERE v.id = vendor_id AND v.profile_id = auth.uid()));

CREATE POLICY "Vendors can update own bids"
    ON public.bids FOR UPDATE USING (EXISTS (
        SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()));

CREATE POLICY "Vendors can delete own bids"
    ON public.bids FOR DELETE USING (EXISTS (
        SELECT 1 FROM public.vendors v WHERE v.id = bids.vendor_id AND v.profile_id = auth.uid()));

CREATE POLICY "Customers can delete bids on their requests"
    ON public.bids FOR DELETE USING (EXISTS (
        SELECT 1 FROM public.requests r WHERE r.id = bids.request_id AND r.customer_id = auth.uid()));

-- ----------------------------------------------------------------
-- 9. RLS POLÄ°TÄ°KALARI â€” ORDERS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Customers can view own orders"   ON public.orders;
DROP POLICY IF EXISTS "Vendors can view own orders"     ON public.orders;
DROP POLICY IF EXISTS "Customers can insert orders"     ON public.orders;
DROP POLICY IF EXISTS "Customers can update orders"     ON public.orders;
DROP POLICY IF EXISTS "Orders viewable by participants" ON public.orders;

CREATE POLICY "Orders viewable by participants" ON public.orders FOR SELECT
    USING (auth.uid() = customer_id OR
           auth.uid() IN (SELECT profile_id FROM public.vendors WHERE id = vendor_id));

CREATE POLICY "Customers can insert orders" ON public.orders FOR INSERT
    WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update orders" ON public.orders FOR UPDATE
    USING (auth.uid() = customer_id OR
           auth.uid() IN (SELECT profile_id FROM public.vendors WHERE id = vendor_id));

-- ----------------------------------------------------------------
-- 10. RLS POLÄ°TÄ°KALARI â€” ORDER_UPDATES
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Order updates are viewable by order participants" ON public.order_updates;
DROP POLICY IF EXISTS "Vendors can insert order updates"                 ON public.order_updates;
DROP POLICY IF EXISTS "Users can view order updates"                     ON public.order_updates;

CREATE POLICY "Order updates are viewable by order participants"
    ON public.order_updates FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.orders o
        LEFT JOIN public.vendors v ON v.id = o.vendor_id
        WHERE o.id = order_updates.order_id
          AND (o.customer_id = auth.uid() OR v.profile_id = auth.uid())
    ));

CREATE POLICY "Vendors can insert order updates"
    ON public.order_updates FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.orders o
        JOIN public.vendors v ON v.id = o.vendor_id
        WHERE o.id = order_id AND v.profile_id = auth.uid()
    ));

-- ----------------------------------------------------------------
-- 11. RLS POLÄ°TÄ°KALARI â€” MESSAGES
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own messages"                  ON public.messages;
DROP POLICY IF EXISTS "Users can insert messages"                          ON public.messages;
DROP POLICY IF EXISTS "Users can update read status of received messages"  ON public.messages;

CREATE POLICY "Users can view their own messages"   ON public.messages FOR SELECT
    USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can insert messages"           ON public.messages FOR INSERT
    WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can update read status of received messages" ON public.messages FOR UPDATE
    USING (auth.uid() = receiver_id);

-- ----------------------------------------------------------------
-- 12. RLS POLÄ°TÄ°KALARI â€” NOTIFICATIONS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own notifications"   ON public.notifications;
DROP POLICY IF EXISTS "System can insert notifications"    ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications"   ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can insert notifications"    ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

-- ----------------------------------------------------------------
-- 13. RLS POLÄ°TÄ°KALARI â€” REVIEWS
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Reviews are publicly viewable"                     ON public.reviews;
DROP POLICY IF EXISTS "Customers can create reviews for delivered orders"  ON public.reviews;

CREATE POLICY "Reviews are publicly viewable"                    ON public.reviews FOR SELECT USING (is_visible = true);
CREATE POLICY "Customers can create reviews for delivered orders" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = reviewer_id);

-- ----------------------------------------------------------------
-- 14. RLS POLÄ°TÄ°KALARI â€” DISPUTES
-- ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view disputes on their orders" ON public.disputes;
DROP POLICY IF EXISTS "Users can open disputes on their orders" ON public.disputes;

CREATE POLICY "Users can view disputes on their orders" ON public.disputes FOR SELECT
    USING (auth.uid() = opened_by OR auth.uid() IN (
        SELECT customer_id FROM public.orders WHERE id = order_id
        UNION
        SELECT v.profile_id FROM public.orders o JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
    ));

CREATE POLICY "Users can open disputes on their orders" ON public.disputes FOR INSERT
    WITH CHECK (auth.uid() = opened_by AND auth.uid() IN (
        SELECT customer_id FROM public.orders WHERE id = order_id
        UNION
        SELECT v.profile_id FROM public.orders o JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
    ));

-- ----------------------------------------------------------------
-- 15. STORAGE â€” public_media bucket
-- ----------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('public_media', 'public_media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public media is viewable by everyone"  ON storage.objects;
DROP POLICY IF EXISTS "Auth users can upload public media"    ON storage.objects;
DROP POLICY IF EXISTS "Users can update own media"            ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own media"            ON storage.objects;

CREATE POLICY "Public media is viewable by everyone" ON storage.objects FOR SELECT USING (bucket_id = 'public_media');
CREATE POLICY "Auth users can upload public media"   ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'public_media' AND auth.role() = 'authenticated');
CREATE POLICY "Users can update own media"           ON storage.objects FOR UPDATE USING (bucket_id = 'public_media' AND auth.uid() = owner);
CREATE POLICY "Users can delete own media"           ON storage.objects FOR DELETE USING (bucket_id = 'public_media' AND auth.uid() = owner);

-- ----------------------------------------------------------------
-- ----------------------------------------------------------------
-- 16. REVIEWS TABLOSU EK KOLONLAR + TRIGGER TEMIZLEME
-- ----------------------------------------------------------------
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc', now());
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.profiles(id);

-- Eski bozuk trigger'lari temizle
DO $$
DECLARE trig RECORD;
BEGIN
  FOR trig IN SELECT trigger_name FROM information_schema.triggers WHERE event_object_table = 'reviews' AND event_object_schema = 'public' LOOP
    EXECUTE 'DROP TRIGGER IF EXISTS ' || trig.trigger_name || ' ON public.reviews';
  END LOOP;
END $$;

-- ----------------------------------------------------------------
-- 17. VENDOR RATING OTOMATIK GUNCELLEME (DB Trigger)
-- ----------------------------------------------------------------
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.vendors SET
    rating = (SELECT ROUND(AVG(rating)::numeric, 2) FROM public.reviews
              WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = true),
    review_count = (SELECT COUNT(*) FROM public.reviews
                    WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = true)
  WHERE id = COALESCE(NEW.vendor_id, OLD.vendor_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS after_review_change ON public.reviews;
CREATE TRIGGER after_review_change
    AFTER INSERT OR UPDATE ON public.reviews
    FOR EACH ROW EXECUTE FUNCTION update_vendor_rating();

-- ----------------------------------------------------------------
-- 17. AUTH TRIGGER â€” Yeni kullanÄ±cÄ± kaydÄ±nda profil oluÅŸtur
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email, new.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ----------------------------------------------------------------
-- 18. REALTIME â€” AnlÄ±k gÃ¼ncelleme iÃ§in tablolarÄ± yayÄ±na ekle
-- ----------------------------------------------------------------
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;      EXCEPTION WHEN others THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;  EXCEPTION WHEN others THEN NULL; END $$;

-- ================================================================
-- KURULUM TAMAMLANDI
-- ================================================================


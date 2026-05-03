-- FAZ 9: Anlaşmazlık (Dispute) Sistemi
-- Supabase SQL Editor'de çalıştırın.

CREATE TYPE dispute_status AS ENUM ('open', 'reviewing', 'resolved', 'rejected');
CREATE TYPE resolution_type AS ENUM ('full_refund', 'partial_refund', 'release_payment', 'cancelled');

CREATE TABLE public.disputes (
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
  created_at       TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view disputes on their orders"
ON public.disputes FOR SELECT
USING (
  auth.uid() = opened_by
  OR auth.uid() IN (
    SELECT customer_id FROM public.orders WHERE id = order_id
    UNION
    SELECT v.profile_id FROM public.orders o JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
  )
);

CREATE POLICY "Users can open disputes on their orders"
ON public.disputes FOR INSERT
WITH CHECK (
  auth.uid() = opened_by
  AND auth.uid() IN (
    SELECT customer_id FROM public.orders WHERE id = order_id
    UNION
    SELECT v.profile_id FROM public.orders o JOIN public.vendors v ON v.id = o.vendor_id WHERE o.id = order_id
  )
);

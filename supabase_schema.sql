-- Özel Üretim Mobilya Pazaryeri Veritabanı Şeması
-- Bu kodları Supabase dashboard'unda "SQL Editor" sekmesine yapıştırıp çalıştırın (RUN).

-- 1. Eklentilerin aktif edilmesi
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Özel veri tipleri (ENUMS)
CREATE TYPE user_role AS ENUM ('customer', 'vendor', 'admin');
CREATE TYPE request_status AS ENUM ('open', 'awarded', 'closed', 'cancelled');
CREATE TYPE bid_status AS ENUM ('pending', 'accepted', 'rejected', 'withdrawn');
CREATE TYPE order_status AS ENUM ('pending', 'not_started', 'cutting', 'painting', 'shipped', 'delivered', 'cancelled');
CREATE TYPE escrow_status AS ENUM ('held', 'released', 'refunded');

-- 3. Tabloların oluşturulması

-- Kullanıcılar tablosu (Supabase Auth ile senkronize çalışacak temel profil verisi)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    role user_role DEFAULT 'customer'::user_role NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Satıcı/Üretici profilleri
CREATE TABLE public.vendors (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    company_name TEXT NOT NULL,
    tax_no TEXT,
    tax_office TEXT,
    address TEXT,
    city TEXT,
    bio TEXT,
    is_verified BOOLEAN DEFAULT FALSE NOT NULL,
    rating DECIMAL(3,2) DEFAULT 0.0,
    review_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Müşteri Talepleri (RFP - Request For Proposal)
CREATE TABLE public.requests (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    customer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    dimensions TEXT,
    material_preference TEXT,
    budget_min DECIMAL(12,2),
    budget_max DECIMAL(12,2),
    target_date DATE,
    status request_status DEFAULT 'open'::request_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Taleplere Eklenen Görseller (Referanslar)
CREATE TABLE public.request_media (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    media_url TEXT NOT NULL,
    media_type TEXT DEFAULT 'image',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Teklifler (Satıcıların taleplere verdiği teklifler)
CREATE TABLE public.bids (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id UUID REFERENCES public.requests(id) ON DELETE CASCADE NOT NULL,
    vendor_id UUID REFERENCES public.vendors(id) ON DELETE CASCADE NOT NULL,
    price DECIMAL(12,2) NOT NULL,
    production_days INTEGER NOT NULL,
    shipping_included BOOLEAN DEFAULT FALSE NOT NULL,
    warranty_months INTEGER DEFAULT 0,
    notes TEXT,
    status bid_status DEFAULT 'pending'::bid_status NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(request_id, vendor_id) -- Bir satıcı bir talebe 1 teklif verebilir
);

-- Siparişler (Kabul edilen teklifler siparişe dönüşür)
CREATE TABLE public.orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    request_id UUID REFERENCES public.requests(id) NOT NULL,
    bid_id UUID REFERENCES public.bids(id) NOT NULL,
    customer_id UUID REFERENCES public.profiles(id) NOT NULL,
    vendor_id UUID REFERENCES public.vendors(id) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    escrow_status escrow_status DEFAULT 'held'::escrow_status NOT NULL,
    production_status order_status DEFAULT 'pending'::order_status NOT NULL,
    shipping_address TEXT,
    tracking_no TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Üretim Aşaması Güncellemeleri (Satıcı fotoğraf yükler)
CREATE TABLE public.order_updates (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
    status order_status NOT NULL,
    note TEXT,
    media_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Temel RLS (Row Level Security) Politikaları

-- Tablolarda RLS'i aktif et
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;

-- Profiller: Herkes profilleri okuyabilir, ama sadece kendi profilini güncelleyebilir.
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Satıcılar: Herkes satıcıları okuyabilir, ancak sadece satıcı kendisini güncelleyebilir.
CREATE POLICY "Vendors are viewable by everyone." ON public.vendors FOR SELECT USING (true);
CREATE POLICY "Users can insert vendor profile." ON public.vendors FOR INSERT WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Vendors can update own profile." ON public.vendors FOR UPDATE USING (auth.uid() = profile_id);

-- Talepler: Herkes (ziyaretçiler dahil) aktif talepleri görebilir, sadece müşteri talep oluşturabilir.
CREATE POLICY "Requests viewable by everyone." ON public.requests FOR SELECT USING (true);
CREATE POLICY "Customers can insert requests." ON public.requests FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Customers can update own requests." ON public.requests FOR UPDATE USING (auth.uid() = customer_id);

-- Teklifler: Müşteri kendi talebine gelen teklifleri görür, satıcılar sadece kendi tekliflerini görür.
CREATE POLICY "Vendors can view own bids" ON public.bids FOR SELECT USING (auth.uid() IN (SELECT profile_id FROM public.vendors WHERE id = vendor_id));
CREATE POLICY "Customers can view bids on their requests" ON public.bids FOR SELECT USING (auth.uid() IN (SELECT customer_id FROM public.requests WHERE id = request_id));
CREATE POLICY "Vendors can insert bids." ON public.bids FOR INSERT WITH CHECK (auth.uid() IN (SELECT profile_id FROM public.vendors WHERE id = vendor_id));

-- Auth (Kullanıcı kayıt olduğunda public.profiles tablosuna otomatik ekleme yapan trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email, new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

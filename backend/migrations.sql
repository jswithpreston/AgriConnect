-- Run this entire script in Supabase SQL Editor

-- Safe to re-run. Run this entire script in the Supabase SQL Editor.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create users table
CREATE TABLE IF NOT EXISTS public.users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT CHECK (role IN ('farmer','buyer')) NOT NULL,
  avatar_url TEXT,
  rating DECIMAL(3,1) DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT false,
  district TEXT,
  state TEXT,
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  address TEXT,
  joined_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create listings table
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  crop TEXT NOT NULL,
  variety TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price > 0),
  price_per TEXT NOT NULL,
  quality TEXT CHECK (quality IN ('A','B','C')) NOT NULL,
  harvest_date DATE,
  images TEXT[] DEFAULT '{}',
  description TEXT,
  lat DECIMAL(10,7),
  lng DECIMAL(10,7),
  district TEXT,
  state TEXT,
  is_available BOOLEAN DEFAULT true,
  views INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create conversations table
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  farmer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  buyer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create messages table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  status TEXT DEFAULT 'sent',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- For databases created from an earlier version of this script
ALTER TABLE public.messages ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create function for trending crops
CREATE OR REPLACE FUNCTION public.get_trending_crops()
RETURNS TABLE(crop TEXT, count BIGINT)
LANGUAGE sql
STABLE
AS $$
  SELECT crop, COUNT(*)::BIGINT
  FROM public.listings
  WHERE is_available = true
  GROUP BY crop
  ORDER BY count DESC
  LIMIT 5;
$$;

-- Atomic view counter (called by GET /listings/:id)
CREATE OR REPLACE FUNCTION public.increment_listing_views(row_id UUID)
RETURNS VOID
LANGUAGE sql
AS $$
  UPDATE public.listings SET views = views + 1 WHERE id = row_id;
$$;

-- Keep listings.updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS listings_set_updated_at ON public.listings;
CREATE TRIGGER listings_set_updated_at BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- One conversation per farmer/buyer/listing
CREATE UNIQUE INDEX IF NOT EXISTS uniq_conversation_participants_listing
  ON public.conversations (farmer_id, buyer_id, COALESCE(listing_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_listings_farmer_id ON public.listings(farmer_id);
CREATE INDEX IF NOT EXISTS idx_listings_district ON public.listings(district);
CREATE INDEX IF NOT EXISTS idx_listings_crop ON public.listings USING GIN(crop gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_listings_created_at ON public.listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_farmer_id ON public.conversations(farmer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_buyer_id ON public.conversations(buyer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON public.conversations(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);

-- Row Level Security: ENABLED with no policies for anon/authenticated roles.
-- The backend uses the service-role key, which bypasses RLS, so the API keeps working,
-- while anyone holding the public anon key (e.g. shipped in the app) can read nothing.
-- If you later add Supabase Realtime or direct client access, add explicit policies first.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.users, public.listings, public.conversations, public.messages FROM anon, authenticated;

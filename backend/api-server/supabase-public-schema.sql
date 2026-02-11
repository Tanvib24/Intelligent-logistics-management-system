-- Create users table in public schema for Supabase REST API
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/hrawioxahfinjocdyelg/sql/new

-- Drop table if exists (be careful in production!)
DROP TABLE IF EXISTS public.users CASCADE;

-- Create users table
CREATE TABLE public.users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('Super_Admin', 'Admin', 'MSME_Seller', 'MSME_Buyer', 'Driver')),
  msme_id UUID,
  driver_id UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);
CREATE INDEX idx_users_msme_id ON public.users(msme_id);
CREATE INDEX idx_users_driver_id ON public.users(driver_id);

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read their own data
CREATE POLICY "Users can read own data"
  ON public.users
  FOR SELECT
  USING (auth.uid() = user_id);

-- Create policy to allow service role to do everything
CREATE POLICY "Service role can do everything"
  ON public.users
  FOR ALL
  USING (auth.role() = 'service_role');

-- Create policy to allow authenticated users to insert (for registration)
CREATE POLICY "Allow authenticated insert"
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create policy to allow users to update their own data
CREATE POLICY "Users can update own data"
  ON public.users
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON public.users TO authenticated;
GRANT ALL ON public.users TO service_role;

-- Success message
SELECT 'Users table created successfully in public schema!' as message;

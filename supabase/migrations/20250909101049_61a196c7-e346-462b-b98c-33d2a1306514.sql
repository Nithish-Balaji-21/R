-- Create enum types for user roles and status
CREATE TYPE public.user_role AS ENUM ('admin', 'distributor', 'beneficiary');
CREATE TYPE public.distribution_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.allocation_status AS ENUM ('allocated', 'confirmed', 'collected', 'missed');
CREATE TYPE public.ration_category AS ENUM ('grain', 'oil', 'sugar', 'pulses', 'other');

-- Create profiles table for user management
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'beneficiary',
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create distribution centers table
CREATE TABLE public.distribution_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  manager_id UUID REFERENCES public.profiles(id),
  capacity INTEGER DEFAULT 100,
  operating_hours TEXT,
  contact_phone TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create beneficiaries table
CREATE TABLE public.beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  ration_card_number TEXT UNIQUE NOT NULL,
  family_size INTEGER NOT NULL,
  income_category TEXT,
  preferred_center_id UUID REFERENCES public.distribution_centers(id),
  eligibility_verified BOOLEAN DEFAULT false,
  monthly_quota JSONB, -- stores quota for each item type
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ration items table
CREATE TABLE public.ration_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category ration_category NOT NULL,
  unit TEXT NOT NULL, -- kg, litre, etc.
  price_per_unit DECIMAL(10, 2),
  description TEXT,
  nutritional_info JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create inventory/stock table
CREATE TABLE public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID REFERENCES public.distribution_centers(id) ON DELETE CASCADE,
  item_id UUID REFERENCES public.ration_items(id) ON DELETE CASCADE,
  current_stock DECIMAL(10, 2) NOT NULL DEFAULT 0,
  minimum_threshold DECIMAL(10, 2) DEFAULT 10,
  maximum_capacity DECIMAL(10, 2) DEFAULT 1000,
  last_restocked_at TIMESTAMP WITH TIME ZONE,
  expiry_date DATE,
  batch_number TEXT,
  supplier_info JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(center_id, item_id, batch_number)
);

-- Create slot allocations table
CREATE TABLE public.slot_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID REFERENCES public.beneficiaries(id) ON DELETE CASCADE,
  center_id UUID REFERENCES public.distribution_centers(id),
  allocation_date DATE NOT NULL,
  time_slot TIME NOT NULL,
  estimated_duration INTEGER DEFAULT 15, -- minutes
  priority_score INTEGER DEFAULT 0, -- AI-calculated priority
  status allocation_status DEFAULT 'allocated',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  confirmed_at TIMESTAMP WITH TIME ZONE,
  collected_at TIMESTAMP WITH TIME ZONE
);

-- Create distributions table
CREATE TABLE public.distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  allocation_id UUID REFERENCES public.slot_allocations(id),
  distributor_id UUID REFERENCES public.profiles(id),
  items_distributed JSONB NOT NULL, -- array of {item_id, quantity, unit}
  total_amount DECIMAL(10, 2),
  distribution_status distribution_status DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create NGOs table for surplus redistribution
CREATE TABLE public.ngos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  registration_number TEXT UNIQUE,
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  specialization TEXT[], -- areas of focus
  capacity_per_month INTEGER,
  verification_status BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create surplus redistributions table
CREATE TABLE public.surplus_redistributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_id UUID REFERENCES public.distribution_centers(id),
  ngo_id UUID REFERENCES public.ngos(id),
  items JSONB NOT NULL, -- surplus items being redistributed
  scheduled_pickup_date DATE,
  status TEXT DEFAULT 'scheduled',
  pickup_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create IoT sensors table
CREATE TABLE public.iot_sensors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sensor_id TEXT UNIQUE NOT NULL,
  center_id UUID REFERENCES public.distribution_centers(id),
  sensor_type TEXT NOT NULL, -- weight, temperature, humidity, etc.
  location_description TEXT,
  last_reading JSONB,
  last_reading_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  calibration_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distribution_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ration_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slot_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ngos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surplus_redistributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.iot_sensors ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create RLS policies for beneficiaries
CREATE POLICY "Beneficiaries can view their own data" ON public.beneficiaries
  FOR SELECT USING (
    user_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

CREATE POLICY "Only authenticated users can insert beneficiary data" ON public.beneficiaries
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create RLS policies for distribution centers
CREATE POLICY "Everyone can view active distribution centers" ON public.distribution_centers
  FOR SELECT USING (is_active = true);

CREATE POLICY "Only admins can modify distribution centers" ON public.distribution_centers
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create RLS policies for ration items
CREATE POLICY "Everyone can view active ration items" ON public.ration_items
  FOR SELECT USING (is_active = true);

CREATE POLICY "Only admins can modify ration items" ON public.ration_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create RLS policies for inventory
CREATE POLICY "Distributors can view inventory for their centers" ON public.inventory
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.distribution_centers dc
      JOIN public.profiles p ON dc.manager_id = p.id
      WHERE dc.id = inventory.center_id AND p.id = auth.uid()
    ) OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Create RLS policies for slot allocations
CREATE POLICY "Beneficiaries can view their own allocations" ON public.slot_allocations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.beneficiaries b 
      WHERE b.id = slot_allocations.beneficiary_id AND b.user_id = auth.uid()
    ) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'beneficiary')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Insert some sample data for ration items
INSERT INTO public.ration_items (name, category, unit, price_per_unit, description) VALUES
('Rice', 'grain', 'kg', 25.00, 'Premium quality rice'),
('Wheat', 'grain', 'kg', 20.00, 'Whole wheat flour'),
('Cooking Oil', 'oil', 'litre', 120.00, 'Refined sunflower oil'),
('Sugar', 'sugar', 'kg', 40.00, 'Crystal white sugar'),
('Toor Dal', 'pulses', 'kg', 80.00, 'Split pigeon peas'),
('Moong Dal', 'pulses', 'kg', 90.00, 'Split green gram');

-- Insert sample distribution center
INSERT INTO public.distribution_centers (name, address, latitude, longitude, capacity, operating_hours, contact_phone) VALUES
('Central Distribution Center', '123 Main Street, City Center', 28.6139, 77.2090, 200, '9:00 AM - 5:00 PM', '+91-98765-43210');
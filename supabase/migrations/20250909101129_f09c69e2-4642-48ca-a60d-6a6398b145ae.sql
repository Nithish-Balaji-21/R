-- Fix security issues: Add missing RLS policies for tables without policies

-- Add RLS policies for distributions table
CREATE POLICY "Distributors can view their distributions" ON public.distributions
  FOR SELECT USING (
    distributor_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.slot_allocations sa
      JOIN public.beneficiaries b ON sa.beneficiary_id = b.id
      WHERE sa.id = distributions.allocation_id AND b.user_id = auth.uid()
    ) OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Distributors can create distributions" ON public.distributions
  FOR INSERT WITH CHECK (
    distributor_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

CREATE POLICY "Distributors can update their distributions" ON public.distributions
  FOR UPDATE USING (
    distributor_id = auth.uid() AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

-- Add RLS policies for NGOs table
CREATE POLICY "Everyone can view verified NGOs" ON public.ngos
  FOR SELECT USING (verification_status = true);

CREATE POLICY "Only admins can modify NGOs" ON public.ngos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Add RLS policies for surplus redistributions
CREATE POLICY "NGOs and distributors can view relevant redistributions" ON public.surplus_redistributions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor')) OR
    EXISTS (
      SELECT 1 FROM public.ngos n 
      WHERE n.id = surplus_redistributions.ngo_id AND n.email = (SELECT email FROM public.profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Distributors can create surplus redistributions" ON public.surplus_redistributions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

-- Add RLS policies for IoT sensors
CREATE POLICY "Distributors can view sensors for their centers" ON public.iot_sensors
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.distribution_centers dc
      JOIN public.profiles p ON dc.manager_id = p.id
      WHERE dc.id = iot_sensors.center_id AND p.id = auth.uid()
    ) OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Only admins can modify IoT sensors" ON public.iot_sensors
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Fix function search path issues by updating existing functions with proper search_path
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Add missing RLS policies for slot allocations (additional policies for insert/update)
CREATE POLICY "Distributors can create slot allocations" ON public.slot_allocations
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

CREATE POLICY "Distributors can update slot allocations" ON public.slot_allocations
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

-- Add missing RLS policies for inventory (additional policies for insert/update)
CREATE POLICY "Distributors can update inventory for their centers" ON public.inventory
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.distribution_centers dc
      JOIN public.profiles p ON dc.manager_id = p.id
      WHERE dc.id = inventory.center_id AND p.id = auth.uid()
    ) OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Distributors can create inventory records" ON public.inventory
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );

-- Add missing RLS policies for beneficiaries (additional policies for update)
CREATE POLICY "Beneficiaries can update their own data" ON public.beneficiaries
  FOR UPDATE USING (
    user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'distributor'))
  );
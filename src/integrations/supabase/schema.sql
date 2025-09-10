-- Smart Ration 360°: Core schema for Supabase (Postgres)
-- Run this in Supabase SQL editor or psql.

-- Profiles (mirror of auth.users with extra fields)
create table if not exists public.profiles (
	id uuid primary key,
	email text,
	full_name text,
	role text check (role in ('beneficiary','distributor','admin')) not null default 'beneficiary',
	phone text,
	address text,
	pincode text,
	created_at timestamptz default now()
);

-- Distribution centers
create table if not exists public.distribution_centers (
	id uuid primary key default gen_random_uuid(),
	name text not null,
	address text,
	latitude double precision,
	longitude double precision,
	manager_id uuid references public.profiles(id) on delete set null,
	is_active boolean default true,
	shop_status text check (shop_status in ('open','closed')) default 'open',
	special_announcements text,
	available_slots integer default 0,
	daily_capacity integer,
	current_stock_level numeric default 0,
	fraud_risk_score numeric default 0,
	green_rating text,
	last_status_update timestamptz default now()
);

-- Ration items (catalog)
create table if not exists public.ration_items (
	id uuid primary key default gen_random_uuid(),
	name text not null unique,
	unit text not null default 'kg'
);

-- Stocks per center per item
create table if not exists public.stocks (
	id uuid primary key default gen_random_uuid(),
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	item_id uuid not null references public.ration_items(id) on delete restrict,
	quantity_kg numeric not null default 0,
	updated_at timestamptz default now(),
	unique(center_id, item_id)
);

-- Stock movements (inbound/outbound)
create table if not exists public.stock_movements (
	id uuid primary key default gen_random_uuid(),
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	item_id uuid not null references public.ration_items(id) on delete restrict,
	movement_type text check (movement_type in ('inbound','outbound')) not null,
	quantity_kg numeric not null,
	occurred_at timestamptz not null default now(),
	note text
);

-- Beneficiaries
create table if not exists public.beneficiaries (
	id uuid primary key default gen_random_uuid(),
	user_id uuid not null references public.profiles(id) on delete cascade,
	ration_card_number text unique,
	family_size integer,
	address text,
	pincode text,
	preferred_center_id uuid references public.distribution_centers(id) on delete set null,
	eligibility_verified boolean default false,
	reward_points_balance integer default 0,
	is_elderly boolean default false,
	is_disabled boolean default false,
	biometric_enrolled boolean default false,
	created_at timestamptz default now()
);

-- Slot booking requests (beneficiary -> center, desired date/time and items)
create table if not exists public.slot_booking_requests (
	id uuid primary key default gen_random_uuid(),
	beneficiary_id uuid not null references public.beneficiaries(id) on delete cascade,
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	preferred_date date not null,
	time_slot text not null,
	requested_items jsonb not null default '{}',
	special_requirements text,
	status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
	created_at timestamptz default now()
);

-- Distributions (issues) to beneficiaries
create table if not exists public.distributions (
	id uuid primary key default gen_random_uuid(),
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	beneficiary_id uuid not null references public.beneficiaries(id) on delete cascade,
	item_id uuid not null references public.ration_items(id) on delete restrict,
	quantity_kg numeric not null,
	issued_at timestamptz not null default now(),
	biometric_verified boolean default false
);

-- AI demand predictions
create table if not exists public.demand_predictions (
	id uuid primary key default gen_random_uuid(),
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	item_name text not null,
	predicted_demand numeric not null,
	confidence_level numeric not null,
	weather_factor numeric,
	crop_season_factor numeric,
	historical_trend numeric,
	prediction_date date not null
);

-- Green credits tracking
create table if not exists public.green_credits (
	id uuid primary key default gen_random_uuid(),
	center_id uuid not null references public.distribution_centers(id) on delete cascade,
	credit_type text not null,
	credits_earned numeric not null,
	co2_saved_kg numeric not null default 0,
	activity_description text,
	created_at timestamptz default now()
);

-- Policy rules
create table if not exists public.policy_rules (
	id uuid primary key default gen_random_uuid(),
	policy_name text not null,
	rule_type text not null,
	rule_value numeric not null,
	is_active boolean not null default true,
	description text,
	last_updated timestamptz default now()
);

-- Blockchain-like audit log
create table if not exists public.blockchain_records (
	id uuid primary key default gen_random_uuid(),
	transaction_type text not null,
	entity_id text,
	entity_name text,
	transaction_data jsonb,
	hash_value text not null,
	previous_hash text,
	timestamp timestamptz not null default now(),
	verified boolean default true
);

-- Basic helpful indexes
create index if not exists idx_stocks_center_item on public.stocks(center_id, item_id);
create index if not exists idx_movements_center_time on public.stock_movements(center_id, occurred_at desc);
create index if not exists idx_distributions_center_time on public.distributions(center_id, issued_at desc);
create index if not exists idx_beneficiaries_card on public.beneficiaries(ration_card_number);
create index if not exists idx_slot_requests_center_date on public.slot_booking_requests(center_id, preferred_date);

-- RLS enablement
alter table public.profiles enable row level security;
alter table public.distribution_centers enable row level security;
alter table public.ration_items enable row level security;
alter table public.stocks enable row level security;
alter table public.stock_movements enable row level security;
alter table public.beneficiaries enable row level security;
alter table public.slot_booking_requests enable row level security;
alter table public.distributions enable row level security;
alter table public.demand_predictions enable row level security;
alter table public.green_credits enable row level security;
alter table public.policy_rules enable row level security;
alter table public.blockchain_records enable row level security;

-- Simple open read policies for demo; tighten for production
drop policy if exists read_all_profiles on public.profiles;
create policy read_all_profiles on public.profiles for select using (true);

drop policy if exists read_all_centers on public.distribution_centers;
create policy read_all_centers on public.distribution_centers for select using (true);

drop policy if exists read_all_items on public.ration_items;
create policy read_all_items on public.ration_items for select using (true);

drop policy if exists read_all_stocks on public.stocks;
create policy read_all_stocks on public.stocks for select using (true);

drop policy if exists read_all_movements on public.stock_movements;
create policy read_all_movements on public.stock_movements for select using (true);

drop policy if exists read_all_beneficiaries on public.beneficiaries;
create policy read_all_beneficiaries on public.beneficiaries for select using (true);

drop policy if exists read_all_slot_requests on public.slot_booking_requests;
create policy read_all_slot_requests on public.slot_booking_requests for select using (true);

drop policy if exists read_all_distributions on public.distributions;
create policy read_all_distributions on public.distributions for select using (true);

drop policy if exists read_all_predictions on public.demand_predictions;
create policy read_all_predictions on public.demand_predictions for select using (true);

drop policy if exists read_all_credits on public.green_credits;
create policy read_all_credits on public.green_credits for select using (true);

drop policy if exists read_all_policies on public.policy_rules;
create policy read_all_policies on public.policy_rules for select using (true);

drop policy if exists read_all_blockchain on public.blockchain_records;
create policy read_all_blockchain on public.blockchain_records for select using (true);

-- Write policies for admin/distributor actions
drop policy if exists write_centers_admin on public.distribution_centers;
create policy write_centers_admin on public.distribution_centers for all
  using (auth.jwt() ->> 'role' in ('admin'))
  with check (auth.jwt() ->> 'role' in ('admin'));

drop policy if exists write_stocks_admin_dist on public.stocks;
create policy write_stocks_admin_dist on public.stocks for all
  using (auth.jwt() ->> 'role' in ('admin','distributor'))
  with check (auth.jwt() ->> 'role' in ('admin','distributor'));

drop policy if exists write_movements_admin_dist on public.stock_movements;
create policy write_movements_admin_dist on public.stock_movements for all
  using (auth.jwt() ->> 'role' in ('admin','distributor'))
  with check (auth.jwt() ->> 'role' in ('admin','distributor'));

drop policy if exists write_distributions_admin_dist on public.distributions;
create policy write_distributions_admin_dist on public.distributions for all
  using (auth.jwt() ->> 'role' in ('admin','distributor'))
  with check (auth.jwt() ->> 'role' in ('admin','distributor'));

drop policy if exists write_predictions_admin on public.demand_predictions;
create policy write_predictions_admin on public.demand_predictions for all
  using (auth.jwt() ->> 'role' in ('admin'))
  with check (auth.jwt() ->> 'role' in ('admin'));

drop policy if exists write_credits_admin on public.green_credits;
create policy write_credits_admin on public.green_credits for all
  using (auth.jwt() ->> 'role' in ('admin'))
  with check (auth.jwt() ->> 'role' in ('admin'));

drop policy if exists write_policies_admin on public.policy_rules;
create policy write_policies_admin on public.policy_rules for all
  using (auth.jwt() ->> 'role' in ('admin'))
  with check (auth.jwt() ->> 'role' in ('admin'));

drop policy if exists write_blockchain_admin on public.blockchain_records;
create policy write_blockchain_admin on public.blockchain_records for all
  using (auth.jwt() ->> 'role' in ('admin'))
  with check (auth.jwt() ->> 'role' in ('admin'));

-- Self-service policies so users can provision and book

drop policy if exists insert_own_profile on public.profiles;
create policy insert_own_profile on public.profiles for insert
  with check (id = auth.uid());

drop policy if exists update_own_profile on public.profiles;
create policy update_own_profile on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists insert_own_beneficiary on public.beneficiaries;
create policy insert_own_beneficiary on public.beneficiaries for insert
  with check (user_id = auth.uid());

drop policy if exists update_own_beneficiary on public.beneficiaries;
create policy update_own_beneficiary on public.beneficiaries for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Only allow inserting booking requests when the beneficiary belongs to the current user

drop policy if exists insert_own_booking on public.slot_booking_requests;
create policy insert_own_booking on public.slot_booking_requests for insert
  with check (exists (
    select 1 from public.beneficiaries b
    where b.id = slot_booking_requests.beneficiary_id
      and b.user_id = auth.uid()
  ));

-- Allow beneficiaries to update their own pending booking (optional)
drop policy if exists update_own_pending_booking on public.slot_booking_requests;
create policy update_own_pending_booking on public.slot_booking_requests for update
  using (exists (
    select 1 from public.beneficiaries b
    where b.id = slot_booking_requests.beneficiary_id
      and b.user_id = auth.uid()
  ))
  with check (status in ('pending','cancelled'));

-- Helper view: total stock by center (kg)
create or replace view public.v_center_stock_totals as
select s.center_id, sum(s.quantity_kg) as total_quantity_kg
from public.stocks s
group by s.center_id;

-- Helper function: moving average of outbound distributions per day (7-day)
create or replace function public.fn_center_item_daily_outbound(center uuid, item uuid)
returns table(day date, qty numeric)
language sql stable as $$
  select date_trunc('day', d.issued_at)::date as day, sum(d.quantity_kg) as qty
  from public.distributions d
  where d.center_id = center and d.item_id = item
  group by 1
  order by 1;
$$;

create or replace function public.fn_moving_avg(series_qty numeric[], window_size int)
returns numeric[]
language plpgsql as $$
declare
	result numeric[] := '{}';
	acc numeric := 0;
	w int := window_size;
	i int;
	len int := array_length(series_qty,1);
begin
	if len is null then return result; end if;
	for i in 1..len loop
		acc := acc + series_qty[i];
		if i > w then acc := acc - series_qty[i - w]; end if;
		if i >= w then result := array_append(result, acc / w); else result := array_append(result, null); end if;
	end loop;
	return result;
end;$$;

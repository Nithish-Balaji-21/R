-- Smart Ration 360° Seed Data (run after schema.sql)
-- Creates admins, distributors, beneficiaries, centers, inventory, movements, distributions, predictions, credits, and policies

-- 1) Items (idempotent)
insert into public.ration_items (name, unit) values
  ('Rice','kg'), ('Wheat','kg'), ('Edible Oil','kg'), ('Sugar','kg'), ('Dal','kg')
on conflict (name) do nothing;

-- 2) Admins (10)
insert into public.profiles (id, email, full_name, role)
select gen_random_uuid(),
       format('admin%02s@demo.local', gs)::text,
       format('Admin %s', gs)::text,
       'admin'
from generate_series(1, 10) as gs
on conflict (id) do nothing;

-- 3) Distributors (15)
with new_distributors as (
  select gen_random_uuid() as id,
         format('distributor%02s@demo.local', gs)::text as email,
         format('Distributor %s', gs)::text as full_name,
         'distributor'::text as role
  from generate_series(1, 15) as gs
)
insert into public.profiles (id, email, full_name, role)
select id, email, full_name, role from new_distributors
on conflict (id) do nothing;

-- 4) Beneficiaries (50) - profiles only here
with new_beneficiaries as (
  select gen_random_uuid() as id,
         format('user%02s@demo.local', gs)::text as email,
         format('User %s', gs)::text as full_name,
         'beneficiary'::text as role
  from generate_series(1, 50) as gs
)
insert into public.profiles (id, email, full_name, role)
select id, email, full_name, role from new_beneficiaries
on conflict (id) do nothing;

-- 5) Centers (5) managed by first 5 distributors
with dist_mgrs as (
  select p.id as manager_id, row_number() over (order by p.email) as rn
  from public.profiles p
  where p.role = 'distributor'
  limit 5
), centers as (
  select
    gen_random_uuid() as id,
    format('Center %s', rn)::text as name,
    format('%s Market Street', rn)::text as address,
    900 + (rn * 150) as daily_capacity,
    case when rn % 3 = 0 then 'A' when rn % 3 = 1 then 'B' else 'C' end as green_rating,
    'open'::text as shop_status,
    manager_id
  from dist_mgrs
)
insert into public.distribution_centers (id, name, address, daily_capacity, green_rating, shop_status, manager_id)
select * from centers
on conflict (id) do nothing;

-- 6) Link beneficiaries to centers evenly + create beneficiary rows
with bene_profiles as (
  select p.id as profile_id, row_number() over (order by p.email) as rn
  from public.profiles p where p.role = 'beneficiary'
), centers as (
  select c.id as center_id, row_number() over (order by c.name) as rn
  from public.distribution_centers c
), assignments as (
  select bp.profile_id,
         format('RC-%04s', bp.rn) as ration_card_number,
         ((bp.rn - 1) % greatest((select count(*) from centers), 1)) + 1 as center_slot
  from bene_profiles bp
)
insert into public.beneficiaries (
  id, user_id, ration_card_number, family_size, address, pincode,
  preferred_center_id, eligibility_verified, reward_points_balance,
  is_elderly, is_disabled, biometric_enrolled
)
select
  gen_random_uuid(),
  a.profile_id,
  a.ration_card_number,
  3 + (((('x'||substr(md5(a.profile_id::text),1,8))::bit(31))::int) % 3),
  'Demo Address',
  '600001',
  (select c.center_id from centers c where c.rn = a.center_slot),
  true,
  (((('x'||substr(md5(a.profile_id::text),9,8))::bit(31))::int) % 30),
  false, false, false
from assignments a
where not exists (select 1 from public.beneficiaries b where b.user_id = a.profile_id);

-- 7) Initial stocks per center per item (500–1500 kg)
insert into public.stocks (center_id, item_id, quantity_kg)
select c.id, i.id, 500 + floor(random()*1000)::int
from public.distribution_centers c
cross join public.ration_items i
on conflict (center_id, item_id) do update
set quantity_kg = excluded.quantity_kg, updated_at = now();

-- 8) Stock movements (seed some inbound/outbound history last 7 days)
insert into public.stock_movements (center_id, item_id, movement_type, quantity_kg, occurred_at, note)
select c.id,
       i.id,
       (case when random() < 0.5 then 'inbound' else 'outbound' end),
       10 + floor(random()*90)::int,
       now() - ((gs ||' days')::interval),
       'Initial movement'
from public.distribution_centers c
cross join public.ration_items i
cross join generate_series(1, 7) gs;

-- 9) Distributions for last 14 days (for charts and analytics)
with c as (
  select id as center_id from public.distribution_centers
), i as (
  select id as item_id from public.ration_items
), b as (
  select id as beneficiary_id, preferred_center_id from public.beneficiaries
), days as (
  select (current_date - gs) as d from generate_series(0, 13) gs
)
insert into public.distributions (id, center_id, beneficiary_id, item_id, quantity_kg, issued_at, biometric_verified)
select gen_random_uuid(),
       c.center_id,
       b.beneficiary_id,
       i.item_id,
       1 + (random()*4)::int,
       (days.d + time '10:00')::timestamptz + (random()*8 || ' hours')::interval,
       (random() > 0.1)
from c
join b on b.preferred_center_id = c.center_id
join i on true
join days on true
where random() < 0.25;

-- 10) AI Demand Predictions (recent)
insert into public.demand_predictions (center_id, item_name, predicted_demand, confidence_level, weather_factor, crop_season_factor, historical_trend, prediction_date)
select c.id,
       i.name,
       200 + floor(random()*400)::int,
       0.7 + (random()*0.3),
       0.9 + (random()*0.3),
       0.8 + (random()*0.4),
       0.9 + (random()*0.2),
       current_date - (gs::int % 5)
from public.distribution_centers c
cross join public.ration_items i
cross join generate_series(1, 10) gs;

-- 11) Green Credits (recent eco actions)
insert into public.green_credits (center_id, credit_type, credits_earned, co2_saved_kg, activity_description)
select c.id,
       (array['surplus_donation','energy_saving','zero_waste'])[(1 + floor(random()*3))::int],
       10 + floor(random()*50)::int,
       5 + floor(random()*40)::int,
       'Automated credit seed'
from public.distribution_centers c
cross join generate_series(1, 6) gs;

-- 12) Policies
insert into public.policy_rules (policy_name, rule_type, rule_value, is_active, description, last_updated)
values
 ('Minimum Stock Threshold', 'stock_threshold', 100, true, 'Maintain stock above threshold', now()),
 ('Fraud Score Limit', 'fraud_score_limit', 4, true, 'Flag distributions above risk score', now()),
 ('Daily Distribution Limit', 'daily_distribution_limit', 1200, true, 'Center daily outbound cap (kg)', now())
on conflict do nothing;

-- 13) Blockchain-like audit records
insert into public.blockchain_records (transaction_type, entity_id, entity_name, transaction_data, hash_value, previous_hash, timestamp, verified)
select 'policy_update',
       'system',
       'Seeder',
       jsonb_build_object('policy', policy_name, 'value', rule_value),
       encode(sha256((policy_name || rule_type || rule_value)::text::bytea), 'hex'),
       '0',
       now(),
       true
from public.policy_rules
where not exists (
  select 1 from public.blockchain_records r
  where r.transaction_type = 'policy_update' and r.entity_name = 'Seeder'
);

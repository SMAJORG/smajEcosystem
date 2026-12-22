-- SMAJ Ecosystem: equity allocation plan records
-- Apply through the Supabase SQL Editor before using Save in admin-equity.html.
create table if not exists public.equity_allocation_plans (
  id uuid primary key default gen_random_uuid(),
  plan_name text not null,
  legal_entity text,
  status text not null default 'Draft' check (status in ('Draft','Under Review','Approved','Archived')),
  effective_date date,
  allocation jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists equity_allocation_plans_updated_at_idx on public.equity_allocation_plans(updated_at desc);
alter table public.equity_allocation_plans enable row level security;
drop policy if exists "SMAJ admins can read equity allocation plans" on public.equity_allocation_plans;
create policy "SMAJ admins can read equity allocation plans" on public.equity_allocation_plans for select to authenticated using (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
drop policy if exists "SMAJ admins can insert equity allocation plans" on public.equity_allocation_plans;
create policy "SMAJ admins can insert equity allocation plans" on public.equity_allocation_plans for insert to authenticated with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
drop policy if exists "SMAJ admins can update equity allocation plans" on public.equity_allocation_plans;
create policy "SMAJ admins can update equity allocation plans" on public.equity_allocation_plans for update to authenticated using (exists (select 1 from public.admin_users au where au.user_id = auth.uid())) with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
drop policy if exists "SMAJ admins can delete equity allocation plans" on public.equity_allocation_plans;
create policy "SMAJ admins can delete equity allocation plans" on public.equity_allocation_plans for delete to authenticated using (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
create or replace function public.set_equity_allocation_plan_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists equity_allocation_plans_updated_at on public.equity_allocation_plans;
create trigger equity_allocation_plans_updated_at before update on public.equity_allocation_plans for each row execute function public.set_equity_allocation_plan_updated_at();
-- Expose CRUD only to authenticated sessions; RLS below restricts this to SMAJ admins.
grant select, insert, update, delete on table public.equity_allocation_plans to authenticated;

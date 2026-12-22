-- Tighten table grants and pin the trigger function search_path.
revoke all on table public.equity_allocation_plans from anon, public, authenticated;
grant select, insert, update, delete on table public.equity_allocation_plans to authenticated;
alter function public.set_equity_allocation_plan_updated_at() set search_path = '';

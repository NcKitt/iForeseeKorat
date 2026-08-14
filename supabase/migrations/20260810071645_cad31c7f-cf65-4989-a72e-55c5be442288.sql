revoke all on function public.has_role(uuid, public.app_role) from public, anon;
revoke all on function public.current_tier_rank() from public, anon;
revoke all on function public.can_read_report(uuid) from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.update_updated_at_column() from public, anon, authenticated;

grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.current_tier_rank() to authenticated, service_role;
grant execute on function public.can_read_report(uuid) to authenticated, service_role;
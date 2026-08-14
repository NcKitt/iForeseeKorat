drop policy if exists "report assets read gated" on storage.objects;
create policy "report assets read gated" on storage.objects for select to authenticated
using (
  bucket_id = 'report-assets'
  and exists (
    select 1 from public.report_assets a
    where a.bucket_id = 'report-assets'
      and a.object_path = storage.objects.name
      and public.can_read_report(a.report_id)
  )
);

drop policy if exists "report assets admin manage" on storage.objects;
create policy "report assets admin manage" on storage.objects for all to authenticated
using (bucket_id = 'report-assets' and public.has_role(auth.uid(),'system_admin'))
with check (bucket_id = 'report-assets' and public.has_role(auth.uid(),'system_admin'));
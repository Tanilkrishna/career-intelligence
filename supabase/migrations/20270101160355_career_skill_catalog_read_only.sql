-- Read-only catalog projection. Keep career out of the Data API exposed schemas.
grant usage on schema career to service_role;
grant select (id, doc) on career.skills to service_role;

create view public.career_skill_catalog with (security_invoker = true) as
  select id, doc->>'name' as name from career.skills;

revoke all on public.career_skill_catalog from public, anon, authenticated, service_role;
grant select on public.career_skill_catalog to service_role;
notify pgrst, 'reload schema';

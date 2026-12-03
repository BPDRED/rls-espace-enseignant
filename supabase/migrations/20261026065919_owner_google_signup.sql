-- The Auth service alone can check the existing private allowlist before signup.
grant usage on schema rls_private to supabase_auth_admin;
grant select on rls_private.teacher_emails to supabase_auth_admin;
create policy auth_signup_allowlist_read on rls_private.teacher_emails
  for select to supabase_auth_admin using(true);

create function rls_private.before_teacher_signup(event jsonb) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
  if event->'user'->'app_metadata'->>'provider' is distinct from 'google'
    or not exists(select 1 from rls_private.teacher_emails
      where email=lower(event->'user'->>'email')) then
    return jsonb_build_object('error',jsonb_build_object(
      'http_code',403,'message','Accès réservé au compte Google autorisé.'));
  end if;
  return '{}'::jsonb;
end;
$$;
revoke all on function rls_private.before_teacher_signup(jsonb) from public,anon,authenticated;
grant execute on function rls_private.before_teacher_signup(jsonb) to supabase_auth_admin;

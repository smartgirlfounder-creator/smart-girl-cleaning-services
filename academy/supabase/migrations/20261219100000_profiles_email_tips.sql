-- Newsletter consent: people who tick "Send me cleaning business tips" when they create an account.
alter table public.profiles
  add column email_tips boolean not null default false,
  add column email_tips_at timestamptz;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  tips boolean := coalesce((new.raw_user_meta_data ->> 'email_tips')::boolean, false);
begin
  insert into public.profiles (id, full_name, email, email_tips, email_tips_at)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'full_name', 80), ''), coalesce(new.email, ''),
          tips, case when tips then now() else null end);
  update public.platform_admins set user_id = new.id
  where user_id is null and lower(email) = lower(new.email);
  return new;
end;
$$;

revoke execute on function public.handle_new_user from public, anon, authenticated;

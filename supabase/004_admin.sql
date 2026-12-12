-- =========================================
-- VELORA database, part 4: admin support
-- Copies each customer's email onto their profile so the admin
-- Customers screen can show it (auth emails are not readable from the app).
-- =========================================
alter table public.profiles add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and p.email is null;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email);
  return new;
end; $$;

-- Make yourself admin: sign up on the live site first, then run this
-- with your own email in place of the example.
-- update public.profiles set role = 'admin' where email = 'you@example.com';

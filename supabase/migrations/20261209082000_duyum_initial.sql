create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create function private.is_duyum_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal') = 'aal2', false)
  and exists(select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function private.is_duyum_admin() from public;
grant execute on function private.is_duyum_admin() to authenticated;

create table public.specialists (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  name text not null check (length(name) between 2 and 80),
  photo text not null default '/img/specialist-female.jpg',
  role jsonb not null, years integer not null default 0 check (years between 0 and 60),
  education jsonb not null default '[]', certificates text[] not null default '{}',
  bio jsonb not null, approach jsonb not null, service_slugs text[] not null default '{}',
  days jsonb not null, languages jsonb not null,
  sort integer not null default 0, is_active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.test_results (
  id uuid primary key default gen_random_uuid(),
  age_group text not null check (age_group in ('2-3','3-4','4-5','5-7')),
  answers jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) = 8),
  weakest_area text check (weakest_area in ('nitq','emosiya','dostluq','herekat')),
  all_good boolean not null default false, lang text not null default 'az' check (lang in ('az','ru')),
  created_at timestamptz not null default now()
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  parent_name text not null check (length(parent_name) between 2 and 80),
  phone text not null check (length(phone) between 9 and 20),
  child_name text check (length(child_name) <= 60), child_age integer not null check (child_age between 1 and 12),
  service_slug text check (service_slug in ('nitq','emosiya','dostluq','herekat')),
  specialist_slug text check (length(specialist_slug) <= 40),
  visit_date date not null, visit_time time not null, note text check (length(note) <= 1000),
  source text not null default 'site' check (source in ('site','test')),
  test_result_id uuid references public.test_results(id) on delete set null,
  lang text not null default 'az' check (lang in ('az','ru')),
  status text not null default 'new' check (status in ('new','called','confirmed','cancelled')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  contact text not null check (length(contact) between 5 and 120),
  message text not null check (length(message) between 5 and 2000),
  lang text not null default 'az' check (lang in ('az','ru')),
  status text not null default 'new' check (status in ('new','answered')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index duyum_bookings_status_date_idx on public.bookings (status, visit_date);
create index duyum_bookings_test_idx on public.bookings (test_result_id);
create index duyum_bookings_created_idx on public.bookings (created_at desc);
create index duyum_messages_created_idx on public.messages (created_at desc);
create index duyum_test_results_created_idx on public.test_results (created_at desc);
create index duyum_specialists_public_idx on public.specialists (sort, created_at) where is_active;

create function private.touch_duyum_row()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end; $$;
create trigger duyum_specialist_updated before update on public.specialists for each row execute function private.touch_duyum_row();
create trigger duyum_booking_updated before update on public.bookings for each row execute function private.touch_duyum_row();
create trigger duyum_message_updated before update on public.messages for each row execute function private.touch_duyum_row();

alter table public.admins enable row level security;
alter table public.specialists enable row level security;
alter table public.test_results enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;
revoke all on public.admins, public.specialists, public.test_results, public.bookings, public.messages from public, anon, authenticated;
grant select on public.admins to authenticated;
grant select on public.specialists to anon, authenticated;
grant insert, update, delete on public.specialists to authenticated;
grant insert (parent_name,phone,child_name,child_age,service_slug,specialist_slug,visit_date,visit_time,note,source,test_result_id,lang) on public.bookings to anon, authenticated;
grant insert (name,contact,message,lang) on public.messages to anon, authenticated;
grant insert (id,age_group,answers,weakest_area,all_good,lang) on public.test_results to anon, authenticated;
grant select, update, delete on public.bookings, public.messages to authenticated;
grant select, delete on public.test_results to authenticated;

create policy duyum_own_admin on public.admins for select to authenticated using (user_id = (select auth.uid()) and (select private.is_duyum_admin()));
create policy duyum_public_active_specialists on public.specialists for select to anon, authenticated using (is_active);
create policy duyum_admin_specialists on public.specialists for all to authenticated using ((select private.is_duyum_admin())) with check ((select private.is_duyum_admin()));
create policy duyum_submit_booking on public.bookings for insert to anon, authenticated with check (status = 'new');
create policy duyum_submit_message on public.messages for insert to anon, authenticated with check (status = 'new');
create policy duyum_submit_test on public.test_results for insert to anon, authenticated with check (true);
create policy duyum_admin_bookings on public.bookings for all to authenticated using ((select private.is_duyum_admin())) with check ((select private.is_duyum_admin()));
create policy duyum_admin_messages on public.messages for all to authenticated using ((select private.is_duyum_admin())) with check ((select private.is_duyum_admin()));
create policy duyum_admin_tests on public.test_results for select to authenticated using ((select private.is_duyum_admin()));
create policy duyum_admin_delete_tests on public.test_results for delete to authenticated using ((select private.is_duyum_admin()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('specialists','specialists',true,3145728,array['image/jpeg','image/png','image/webp']);
create policy duyum_admin_manage_photos on storage.objects for all to authenticated
using (bucket_id = 'specialists' and (select private.is_duyum_admin()))
with check (bucket_id = 'specialists' and (select private.is_duyum_admin()));

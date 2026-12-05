-- ============================================================================
-- Dev Inventor learning platform – Supabase setup (free plan).
-- 1) First create your admin user: Authentication → Users → Add user →
--    email 2465devendra@gmail.com, your password, tick "Auto Confirm User".
-- 2) Then paste this whole file in SQL Editor → New query → Run.
-- Safe to run again.
-- ============================================================================

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now(),
  last_login timestamptz
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.courses (
  id bigint generated always as identity primary key,
  title text not null,
  description text not null default '',
  category text not null default '',
  level text not null default 'Beginner',
  thumbnail text,                      -- public URL
  thumb_path text,                     -- storage path in "thumbs"
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id bigint generated always as identity primary key,
  course_id bigint not null references public.courses(id) on delete cascade,
  title text not null,
  kind text not null default 'video' check (kind in ('video','youtube','text')),
  video_path text,                     -- storage path in "videos"
  video_url text,                      -- YouTube link
  content text not null default '',
  code text not null default '',
  code_lang text not null default '',
  duration_sec int not null default 0,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists lessons_course_idx on public.lessons(course_id, position);

create table if not exists public.lesson_files (
  id bigint generated always as identity primary key,
  lesson_id bigint not null references public.lessons(id) on delete cascade,
  original_name text not null,
  path text not null,                  -- storage path in "files"
  size bigint not null default 0
);

create table if not exists public.enrollments (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id bigint not null references public.courses(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id bigint not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  time_spent int not null default 0,
  position_sec int not null default 0,
  last_beat timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table if not exists public.activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  seconds int not null default 0,
  primary key (user_id, day)
);

-- ---------- the one admin ----------
-- Only this email can ever be admin. It must be the account you created in step 1.
create or replace function public.owner_email() returns text language sql immutable as $$ select '2465devendra@gmail.com'::text $$;

delete from public.admins a using auth.users u where u.id = a.user_id and lower(u.email) <> public.owner_email();
insert into public.admins(user_id)
  select id from auth.users where lower(email) = public.owner_email()
  on conflict do nothing;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a join auth.users u on u.id = a.user_id
    where a.user_id = auth.uid() and lower(u.email) = public.owner_email()
  )
$$;

-- Nobody can sign up with the owner email from the website.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = public.owner_email() and exists (select 1 from public.admins) then
    raise exception 'This email is reserved';
  end if;
  insert into public.profiles(id, name, email)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)), lower(new.email))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- profiles for users that existed before this script
insert into public.profiles(id, name, email)
  select id, coalesce(nullif(raw_user_meta_data->>'name', ''), split_part(email, '@', 1)), lower(email) from auth.users
  on conflict (id) do nothing;
update public.profiles set name = 'Devendra' where email = public.owner_email() and name = split_part(email, '@', 1);

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_files enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.activity enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('profiles','admins','courses','lessons','lesson_files','enrollments','lesson_progress','activity')
  loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

create policy "profiles: own or admin read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles: own update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "admins: admin read" on public.admins for select using (public.is_admin());

create policy "courses: published or admin" on public.courses for select using (published or public.is_admin());
create policy "courses: admin write" on public.courses for all using (public.is_admin()) with check (public.is_admin());

-- lesson content (videos, notes, code) only for logged-in students
create policy "lessons: students read published" on public.lessons for select
  using (public.is_admin() or (auth.uid() is not null and exists (select 1 from public.courses c where c.id = course_id and c.published)));
create policy "lessons: admin write" on public.lessons for all using (public.is_admin()) with check (public.is_admin());

create policy "files: students read published" on public.lesson_files for select
  using (public.is_admin() or (auth.uid() is not null and exists (
    select 1 from public.lessons l join public.courses c on c.id = l.course_id where l.id = lesson_id and c.published)));
create policy "files: admin write" on public.lesson_files for all using (public.is_admin()) with check (public.is_admin());

create policy "enroll: own or admin read" on public.enrollments for select using (user_id = auth.uid() or public.is_admin());
create policy "enroll: own insert" on public.enrollments for insert with check (
  user_id = auth.uid() and exists (select 1 from public.courses c where c.id = course_id and c.published));

create policy "progress: own or admin read" on public.lesson_progress for select using (user_id = auth.uid() or public.is_admin());
create policy "activity: own or admin read" on public.activity for select using (user_id = auth.uid() or public.is_admin());
-- progress and activity are written only through the functions below

-- ---------- functions used by the website ----------
-- Lesson titles for the course page (visible before logging in, no content).
create or replace function public.course_outline(p_course bigint)
returns table (id bigint, title text, kind text, duration_sec int, "position" int, has_code boolean)
language sql stable security definer set search_path = public as $$
  select l.id, l.title, l.kind, l.duration_sec, l.position,
         (l.code <> '' or exists (select 1 from public.lesson_files f where f.lesson_id = l.id))
  from public.lessons l join public.courses c on c.id = l.course_id
  where l.course_id = p_course and (c.published or public.is_admin())
  order by l.position, l.id
$$;

create or replace function public.course_stats()
returns table (course_id bigint, lesson_count int, total_duration int)
language sql stable security definer set search_path = public as $$
  select c.id, count(l.id)::int, coalesce(sum(l.duration_sec), 0)::int
  from public.courses c left join public.lessons l on l.course_id = c.id
  where c.published or public.is_admin() group by c.id
$$;

create or replace function public.touch_login() returns void
language sql security definer set search_path = public as $$
  update public.profiles set last_login = now() where id = auth.uid()
$$;

-- Time spent: called every ~15 s while a lesson is open. Never counts more than really passed.
create or replace function public.heartbeat(p_lesson bigint, p_seconds int, p_position int)
returns int language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  prev timestamptz;
  allowed int;
  addsec int;
  total int;
begin
  if uid is null then raise exception 'Please log in first.'; end if;
  if not exists (select 1 from public.lessons l join public.courses c on c.id = l.course_id where l.id = p_lesson and c.published) then
    raise exception 'Lesson not found.';
  end if;
  insert into public.lesson_progress(user_id, lesson_id) values (uid, p_lesson) on conflict do nothing;
  select last_beat into prev from public.lesson_progress where user_id = uid and lesson_id = p_lesson for update;
  allowed := case when prev is null then 30 else ceil(extract(epoch from now() - prev))::int + 2 end;
  addsec := greatest(0, least(coalesce(p_seconds, 0), 30, allowed));
  update public.lesson_progress
     set time_spent = time_spent + addsec, position_sec = greatest(0, coalesce(p_position, 0)), last_beat = now(), updated_at = now()
   where user_id = uid and lesson_id = p_lesson
   returning time_spent into total;
  if addsec > 0 then
    insert into public.activity(user_id, day, seconds) values (uid, (now() at time zone 'Asia/Kolkata')::date, addsec)
    on conflict (user_id, day) do update set seconds = public.activity.seconds + excluded.seconds;
  end if;
  return total;
end $$;

create or replace function public.open_lesson(p_lesson bigint) returns void
language plpgsql security definer set search_path = public as $$
declare cid bigint;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  select l.course_id into cid from public.lessons l join public.courses c on c.id = l.course_id where l.id = p_lesson and c.published;
  if cid is null then raise exception 'Lesson not found.'; end if;
  insert into public.enrollments(user_id, course_id) values (auth.uid(), cid) on conflict do nothing;
  insert into public.lesson_progress(user_id, lesson_id) values (auth.uid(), p_lesson) on conflict do nothing;
end $$;

create or replace function public.set_complete(p_lesson bigint, p_completed boolean)
returns int language plpgsql security definer set search_path = public as $$
declare cid bigint; total int; done int;
begin
  perform public.open_lesson(p_lesson);
  update public.lesson_progress set completed = p_completed, completed_at = case when p_completed then now() end, updated_at = now()
   where user_id = auth.uid() and lesson_id = p_lesson;
  select course_id into cid from public.lessons where id = p_lesson;
  select count(*) into total from public.lessons where course_id = cid;
  select count(*) into done from public.lesson_progress p join public.lessons l on l.id = p.lesson_id
   where p.user_id = auth.uid() and l.course_id = cid and p.completed;
  return case when total = 0 then 0 else round(done * 100.0 / total) end;
end $$;

-- Admin: delete a student account completely.
create or replace function public.admin_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin only'; end if;
  if exists (select 1 from public.admins where user_id = p_user) then raise exception 'Admins cannot be deleted here.'; end if;
  delete from auth.users where id = p_user;
end $$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.course_outline(bigint), public.course_stats() to anon, authenticated;
grant execute on function public.heartbeat(bigint, int, int), public.open_lesson(bigint), public.set_complete(bigint, boolean), public.touch_login() to authenticated;
revoke execute on function public.heartbeat(bigint, int, int), public.open_lesson(bigint), public.set_complete(bigint, boolean), public.touch_login() from anon;

-- ---------- table access (new Supabase projects grant nothing by default; row level security above still decides which rows) ----------
grant usage on schema public to anon, authenticated;
grant select on public.courses, public.lessons, public.lesson_files to anon;
grant select, insert, update, delete on public.courses, public.lessons, public.lesson_files to authenticated;
grant select, insert on public.enrollments to authenticated;
grant select, update (name) on public.profiles to authenticated;
grant select on public.admins, public.lesson_progress, public.activity to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.owner_email(), public.is_admin() to anon, authenticated;

-- ---------- storage (thumbnails public, videos and files for logged-in students) ----------
insert into storage.buckets (id, name, public) values ('thumbs', 'thumbs', true) on conflict (id) do update set public = true;
insert into storage.buckets (id, name, public) values ('videos', 'videos', false) on conflict (id) do update set public = false;
insert into storage.buckets (id, name, public) values ('files', 'files', false) on conflict (id) do update set public = false;

drop policy if exists "di admin uploads" on storage.objects;
drop policy if exists "di admin updates" on storage.objects;
drop policy if exists "di admin deletes" on storage.objects;
drop policy if exists "di students read media" on storage.objects;
drop policy if exists "di public thumbs" on storage.objects;
create policy "di admin uploads" on storage.objects for insert to authenticated
  with check (bucket_id in ('thumbs','videos','files') and public.is_admin());
create policy "di admin updates" on storage.objects for update to authenticated
  using (bucket_id in ('thumbs','videos','files') and public.is_admin());
create policy "di admin deletes" on storage.objects for delete to authenticated
  using (bucket_id in ('thumbs','videos','files') and public.is_admin());
create policy "di students read media" on storage.objects for select to authenticated
  using (bucket_id in ('videos','files'));
create policy "di public thumbs" on storage.objects for select using (bucket_id = 'thumbs');

-- Check: this should show your email once. If it shows nothing, do step 1 and run again.
select u.email as admin_email from public.admins a join auth.users u on u.id = a.user_id;

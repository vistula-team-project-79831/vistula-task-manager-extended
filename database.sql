-- Vistula Task Manager Extended – database schema
-- Separate Supabase project (demonstration database) – the database from
-- Practical Assignment 1 is NOT modified.

-- 1. Categories (the "one" side of the relationship)
create table if not exists public.categories (
  id   bigint generated always as identity primary key,
  name text not null
);

-- 2. Tasks (the "many" side of the relationship)
create table if not exists public.tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean not null default false,
  category_id bigint references public.categories(id) on delete set null
);

create index if not exists tasks_category_id_idx on public.tasks(category_id);

-- 3. Row Level Security (public demo: anon key may read and write, no delete of categories)
alter table public.categories enable row level security;
alter table public.tasks      enable row level security;

grant select, insert on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;

drop policy if exists "Public read categories"   on public.categories;
drop policy if exists "Public insert categories" on public.categories;
drop policy if exists "Public read tasks"        on public.tasks;
drop policy if exists "Public insert tasks"      on public.tasks;
drop policy if exists "Public update tasks"      on public.tasks;
drop policy if exists "Public delete tasks"      on public.tasks;

create policy "Public read categories"   on public.categories for select to anon using (true);
create policy "Public insert categories" on public.categories for insert to anon
  with check (length(trim(name)) > 0);

create policy "Public read tasks"   on public.tasks for select to anon using (true);
create policy "Public insert tasks" on public.tasks for insert to anon
  with check (length(trim(title)) > 0);
create policy "Public update tasks" on public.tasks for update to anon
  using (true) with check (length(trim(title)) > 0);
create policy "Public delete tasks" on public.tasks for delete to anon using (true);

-- 4. Sample data
insert into public.categories (name) values ('University'), ('Work'), ('Personal');

insert into public.tasks (title, description, completed, category_id) values
  ('Finish Team Project assignment', 'Categories, filters and statistics page', false,
     (select id from public.categories where name = 'University')),
  ('Read lecture notes', 'Relational databases and foreign keys', true,
     (select id from public.categories where name = 'University')),
  ('Prepare weekly report', null, false,
     (select id from public.categories where name = 'Work')),
  ('Buy groceries', 'Milk, bread, apples', false,
     (select id from public.categories where name = 'Personal'));

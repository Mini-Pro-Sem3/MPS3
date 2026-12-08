create sequence if not exists complaint_no start 240800;
create table if not exists complaints (
  id text primary key default 'CC-' || nextval('complaint_no'),
  category text not null,
  description text not null,
  location text not null,
  ward text,
  lat double precision,
  lng double precision,
  photos text[] not null default '{}',
  reporter_id text not null,
  reporter_name text,
  status text not null default 'Submitted' check (status in ('Submitted','Assigned','In Progress','Resolved')),
  team text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists verifications (
  complaint_id text references complaints on delete cascade,
  device_id text,
  kind text check (kind in ('started','completed')),
  primary key (complaint_id, device_id, kind)
);
create table if not exists comments (
  id bigint generated always as identity primary key,
  complaint_id text not null references complaints on delete cascade,
  author text not null default 'Community member',
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists activity (
  id bigint generated always as identity primary key,
  complaint_id text not null references complaints on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);
-- No policies: only the server (service role key) can access the tables.
alter table complaints add column if not exists reporter_name text;
alter table complaints enable row level security;
alter table verifications enable row level security;
alter table comments enable row level security;
alter table activity enable row level security;
grant usage on schema public to service_role;
grant all on table complaints, verifications, comments, activity to service_role;
grant usage, select on sequence complaint_no to service_role;
insert into storage.buckets (id, name, public) values ('photos','photos',true) on conflict (id) do nothing;

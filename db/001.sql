begin;
select pg_advisory_xact_lock(14270);
create schema if not exists theorem;
revoke all on schema theorem from public;
create table if not exists theorem.series (
  id text primary key, title text not null, source text not null,
  publisher text not null, metadata jsonb not null check(metadata->>'id'=id),
  updated_at timestamptz not null default now()
);
create table if not exists theorem.issues (
  series_id text references theorem.series, label text, metadata jsonb not null,
  primary key(series_id,label)
);
create table if not exists theorem.editions (
  series_id text references theorem.series, edition_key text, metadata jsonb not null,
  primary key(series_id,edition_key)
);
create table if not exists theorem.imports (
  id bigint generated always as identity primary key, started timestamptz not null default now(),
  finished timestamptz, outcome text not null check(outcome in ('running','failed','complete','partial','stale')),
  stats jsonb
);
create table if not exists theorem.catalog (
  slot boolean primary key default true check(slot), attempted timestamptz not null, snapshot jsonb not null
);
create table if not exists theorem.accounts (
  owner text primary key, created_at timestamptz not null default now()
);
create table if not exists theorem.documents (
  owner text references theorem.accounts, kind text, revision integer not null check(revision>0),
  payload jsonb not null, updated_at timestamptz not null default now(), primary key(owner,kind)
);
create table if not exists theorem.entries (
  owner text references theorem.accounts, series_id text references theorem.series,
  ordinal integer not null check(ordinal>=0), entry jsonb not null check(entry->>'id'=series_id),
  primary key(owner,series_id), unique(owner,ordinal)
);
create table if not exists theorem.receipts (
  owner text references theorem.accounts, operation uuid, created_at timestamptz not null default now(),
  primary key(owner,operation)
);
commit;

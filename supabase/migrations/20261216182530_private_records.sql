-- Server only. Each project is a single aggregate so approval, entitlement
-- and enqueue are committed together with an optimistic revision check.
create schema if not exists reel;
revoke all on schema reel from public, anon, authenticated;
create table reel.records (
 kind text not null,
 id text not null,
 rev integer not null default 1,
 body jsonb not null,
 primary key(kind,id)
);
create index reel_queue on reel.records using gin(body jsonb_path_ops) where kind='project';
alter table reel.records enable row level security;
revoke all on reel.records from public,anon,authenticated;
-- No Data API policy. The trusted server uses a dedicated database role.
do $$ begin
 if not exists (select from pg_roles where rolname='reel_backend') then
   create role reel_backend nologin;
 end if;
end $$;
grant usage on schema reel to reel_backend;
grant select,insert,update,delete on reel.records to reel_backend;
create policy server_only on reel.records to reel_backend using(true) with check(true);
insert into storage.buckets(id,name,public,file_size_limit)
values('family-media','family-media',false,524288000)
on conflict (id) do update set public=false;
-- Deny direct client access even if another bucket has permissive rules.
create policy family_media_deny_clients on storage.objects as restrictive
for all to anon,authenticated using(bucket_id <> 'family-media')
with check(bucket_id <> 'family-media');

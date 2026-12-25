-- Only the course Edge Function may call the API. No profile or auth email is exposed by PostgREST.
create schema a101;
revoke all on schema a101 from public, anon, authenticated;
create table a101.accounts (
  owner uuid primary key references auth.users(id) on delete cascade,
  login text not null unique check (login ~ '^[a-zа-яё0-9_-]{3,30}$'),
  version bigint not null default 0,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 64000)
);
create table a101.devices (
  digest text primary key check (length(digest) = 64),
  owner uuid not null references a101.accounts(owner) on delete cascade,
  expires timestamptz not null default now() + interval '30 days'
);
create index a101_devices_owner on a101.devices(owner);
create index a101_devices_expiry on a101.devices(expires);
create table a101.limits (
  bucket text primary key,
  hits int not null,
  expires timestamptz not null
);
create index a101_limits_expiry on a101.limits(expires);
alter table a101.accounts enable row level security;
alter table a101.devices enable row level security;
alter table a101.limits enable row level security;
revoke all on all tables in schema a101 from public, anon, authenticated;

-- app_metadata is set by the admin API only. Concurrent signups for one name are atomic.
create function a101.on_create() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ? 'a101_login' then
    insert into a101.accounts(owner, login) values (new.id, new.raw_app_meta_data->>'a101_login');
  end if;
  return new;
end $$;
revoke all on function a101.on_create() from public, anon, authenticated;
create trigger a101_registration after insert on auth.users for each row execute function a101.on_create();

-- The service key is kept in the function's environment. A device is bound to an
-- owner on sign-in. No client-supplied user id participates in reads or writes.
create function public.a101_service(op text, args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  account a101.accounts;
  identifier uuid;
  hits_count int;
  mail text;
begin
  if op = 'limit' then
    delete from a101.limits where expires < now();
    delete from a101.devices where expires < now();
    insert into a101.limits as l(bucket,hits,expires)
      values (args->>'bucket',1,now() + interval '15 minutes')
      on conflict (bucket) do update set hits = l.hits + 1
      returning hits into hits_count;
    return to_jsonb(hits_count <= (args->>'max')::int);
  elsif op = 'lookup' then
    return (select jsonb_build_object('id',a.owner,'email',u.email)
            from a101.accounts a join auth.users u on u.id=a.owner
            where a.login=args->>'login');
  elsif op = 'issue' then
    insert into a101.devices(digest,owner) values (args->>'digest',(args->>'id')::uuid);
  elsif op = 'revoke' then
    delete from a101.devices where digest=args->>'digest';
    return 'true';
  elsif op = 'revoke_all' then
    delete from a101.devices where owner=(args->>'id')::uuid;
    return 'true';
  elsif op not in ('read','write') then
    raise exception 'unsupported operation';
  end if;

  select owner into identifier from a101.devices
    where digest=args->>'digest' and expires > now();
  if identifier is null then return null; end if;
  select * into account from a101.accounts where owner=identifier for update;
  if not found then return null; end if;
  if op = 'write' then
    if account.version = (args->>'version')::bigint then
      if account.data is distinct from args->'data' then
        update a101.accounts set data=args->'data', version=version+1
          where owner=identifier returning * into account;
      end if;
    elsif account.data is distinct from args->'data' then
      return jsonb_build_object('conflict',true,'version',account.version,'data',account.data);
    end if;
  end if;
  select email into mail from auth.users where id=identifier;
  return jsonb_build_object('id',account.owner,'login',account.login,
    'linked',mail is not null and mail not like '%@a101.invalid',
    'version',account.version,'data',account.data);
end $$;
revoke all on function public.a101_service(text,jsonb) from public, anon, authenticated;
grant execute on function public.a101_service(text,jsonb) to service_role;

-- No public copy of the account. Removing this row revokes its random link.
create table a101.badge_profiles (
  owner uuid primary key references a101.accounts(owner) on delete cascade,
  link uuid not null unique default gen_random_uuid(),
  participation boolean not null default false
);
alter table a101.badge_profiles enable row level security;
revoke all on a101.badge_profiles from public, anon, authenticated;
grant usage on schema a101 to service_role;
grant select (owner, data) on a101.accounts to service_role;
grant select, insert, delete on a101.badge_profiles to service_role;

-- Only the course Edge Function may call this RPC. A public lookup sees
-- badge identifiers only. Management uses the existing expiring session.
create function public.a101_profile(op text, args jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  person uuid;
  settings jsonb;
begin
  if op = 'view-profile' then
    return (
      select jsonb_build_object('badges', array(
        select substr(k, 7) from jsonb_each(a.data) as marks(k,v)
        where left(k,6) = 'badge/' and v = '1'::jsonb
          and (p.participation or k not in ('badge/consent','badge/survey'))
        order by k
      ))
      from a101.badge_profiles p join a101.accounts a on a.owner=p.owner
      where p.link=(args->>'key')::uuid
    );
  end if;
  if op not in ('get-profile','publish-profile','hide-profile') then
    raise exception 'unsupported operation';
  end if;
  -- The existing read locks the account until this transaction ends.
  person := (public.a101_service('read',args)->>'id')::uuid;
  if person is null then return null; end if;
  if op = 'publish-profile' then
    insert into a101.badge_profiles(owner,participation)
      values (person, (args->'participation') is not distinct from 'true'::jsonb)
      on conflict (owner) do nothing;
  elsif op = 'hide-profile' then
    delete from a101.badge_profiles where owner=person;
  end if;
  select jsonb_build_object('key',link,'participation',participation) into settings
    from a101.badge_profiles where owner=person;
  return coalesce(settings, '{"key":null}'::jsonb);
end $$;
revoke all on function public.a101_profile(text,jsonb) from public, anon, authenticated;
grant execute on function public.a101_profile(text,jsonb) to service_role;

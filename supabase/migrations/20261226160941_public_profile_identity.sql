-- Display choices belong to a single public link. Revocation removes both.
alter table a101.badge_profiles
  add column nickname text check (char_length(nickname) between 1 and 24
    and nickname = btrim(nickname) and nickname !~ '[[:cntrl:]]'),
  add column avatar text check (avatar in ('fox','owl','cat','panda','rabbit','bear','penguin','raccoon'));
grant update (nickname, avatar) on a101.badge_profiles to service_role;

create or replace function public.a101_profile(op text, args jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  person uuid;
  settings jsonb;
begin
  if op = 'view-profile' then
    return (
      select jsonb_strip_nulls(jsonb_build_object('nickname',p.nickname,'avatar',p.avatar,'badges',array(
        select substr(k, 7) from jsonb_each(a.data) as marks(k,v)
        where left(k,6) = 'badge/' and v = '1'::jsonb
          and (p.participation or k not in ('badge/consent','badge/survey'))
        order by k
      )))
      from a101.badge_profiles p join a101.accounts a on a.owner=p.owner
      where p.link=(args->>'key')::uuid
    );
  end if;
  if op not in ('get-profile','publish-profile','update-profile','hide-profile') then
    raise exception 'unsupported operation';
  end if;
  -- The existing read locks the account until this transaction ends.
  person := (public.a101_service('read',args)->>'id')::uuid;
  if person is null then return null; end if;
  if op = 'publish-profile' then
    insert into a101.badge_profiles(owner,participation,nickname,avatar)
      values (person, (args->'participation') is not distinct from 'true'::jsonb, args->>'nickname', args->>'avatar')
      on conflict (owner) do nothing;
  elsif op = 'update-profile' then
    -- A stale editor cannot recreate a revoked profile or edit its replacement.
    update a101.badge_profiles set nickname=args->>'nickname', avatar=args->>'avatar'
      where owner=person and link=(args->>'key')::uuid;
    if not found then return '{"key":null}'::jsonb; end if;
  elsif op = 'hide-profile' then
    delete from a101.badge_profiles where owner=person;
  end if;
  select jsonb_strip_nulls(jsonb_build_object('key',link,'participation',participation,
    'nickname',nickname,'avatar',avatar)) into settings
    from a101.badge_profiles where owner=person;
  return coalesce(settings, '{"key":null}'::jsonb);
end $$;
revoke all on function public.a101_profile(text,jsonb) from public, anon, authenticated;
grant execute on function public.a101_profile(text,jsonb) to service_role;

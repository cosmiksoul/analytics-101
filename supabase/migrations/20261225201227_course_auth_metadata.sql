-- GoTrue may set app_metadata in a second statement of the registration transaction.
create or replace function a101.on_create() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ? 'a101_login' then
    insert into a101.accounts(owner, login) values (new.id, new.raw_app_meta_data->>'a101_login')
      on conflict (owner) do nothing;
  end if;
  return new;
end $$;
create or replace trigger a101_registration after insert or update of raw_app_meta_data on auth.users
  for each row execute function a101.on_create();

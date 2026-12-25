-- A single optional, randomly generated recovery code per account. Only the digest is stored.
alter table a101.accounts add column rescue text check(length(rescue) = 64);

create function public.a101_rescue(uid uuid, proof text, issue boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if proof is null or length(proof) <> 64 then return false; end if;
  if issue then
    update a101.accounts set rescue=proof where owner=uid;
  else
    update a101.accounts set rescue=null where owner=uid and rescue=proof;
  end if;
  return found;
end $$;
revoke all on function public.a101_rescue(uuid,text,boolean) from public, anon, authenticated;
grant execute on function public.a101_rescue(uuid,text,boolean) to service_role;

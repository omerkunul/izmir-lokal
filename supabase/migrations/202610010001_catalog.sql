create table public.admin_users (id uuid primary key references auth.users(id) on delete cascade);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
create policy "Admin can read own membership" on public.admin_users for select to authenticated using (id = (select auth.uid()));

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_users where id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table public.venues (
  id text primary key,
  payload jsonb not null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  verification jsonb not null default '{"status":"pending"}',
  coordinates jsonb,
  updated_at timestamptz not null default now()
);
alter table public.venues enable row level security;
revoke all on public.venues from anon, authenticated;
grant select on public.venues to anon, authenticated;
grant insert (id,payload,status), update (id,payload,status), delete on public.venues to authenticated;
create policy "Published catalog or admin" on public.venues for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy "Admin insert" on public.venues for insert to authenticated with check (public.is_admin());
create policy "Admin update" on public.venues for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admin delete" on public.venues for delete to authenticated using (public.is_admin());

create function public.guard_venue() returns trigger language plpgsql set search_path = '' as $$
declare field text; lang text; item jsonb; required boolean;
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and (
    new.payload->>'googleUrl' is distinct from old.payload->>'googleUrl' or
    new.payload->>'moovitUrl' is distinct from old.payload->>'moovitUrl'
  ) then
    new.verification := '{"status":"pending"}'::jsonb;
    new.coordinates := null;
  end if;
  if jsonb_typeof(new.payload) is distinct from 'object' or coalesce(new.payload->>'kind','') not in ('restaurant','sight') then raise exception 'invalidVenue'; end if;
  if length(new.id) = 0 or length(new.id) > 128 then raise exception 'invalidVenue'; end if;
  foreach field in array array['name','address','district','googleUrl','moovitUrl'] loop
    if jsonb_typeof(new.payload->field) is distinct from 'string' or length(new.payload->>field) > 2048 then raise exception 'invalidVenue'; end if;
  end loop;
  if jsonb_typeof(new.payload->'price') is distinct from 'number' then raise exception 'invalidPrice'; end if;
  if (new.payload->>'price')::numeric not between 1 and 4 or (new.payload->>'price')::numeric <> trunc((new.payload->>'price')::numeric) then raise exception 'invalidPrice'; end if;
  if jsonb_typeof(new.payload->'popularity') is distinct from 'number' then raise exception 'invalidPopularity'; end if;
  if (new.payload->>'popularity')::numeric not between 0 and 100 then raise exception 'invalidPopularity'; end if;
  if jsonb_typeof(new.payload->'openingYear') is distinct from 'null' then
    if jsonb_typeof(new.payload->'openingYear') is distinct from 'number' then raise exception 'invalidYear'; end if;
    if (new.payload->>'openingYear')::numeric not between 1500 and extract(year from current_date) or (new.payload->>'openingYear')::numeric <> trunc((new.payload->>'openingYear')::numeric) then raise exception 'invalidYear'; end if;
  end if;
  if coalesce(new.payload->>'category','') not in ('lokanta','restaurant','buffet','cafe','seafood','bakery','streetFood') or
    coalesce(new.payload->>'sightCategory','') not in ('culture','nature','history','shopping') or
    coalesce(new.payload->>'parking','') not in ('private','nearby','street','none','unknown') then raise exception 'invalidVenue'; end if;
  if jsonb_typeof(new.payload->'diets') is distinct from 'array' then raise exception 'invalidVenue'; end if;
  for item in select value from jsonb_array_elements(new.payload->'diets') loop
    if jsonb_typeof(item) is distinct from 'string' or item #>> '{}' not in ('vegetarian','vegan','halal','glutenFree') then raise exception 'invalidVenue'; end if;
  end loop;
  if jsonb_typeof(new.payload->'amenities') is distinct from 'object' then raise exception 'invalidVenue'; end if;
  foreach field in array array['smokeFree','airConditioning','germanSpeaking','accessible','outdoor','highChair','cardPayment','wifi','reservation'] loop
    if coalesce(new.payload->'amenities'->>field,'') not in ('yes','no','unknown') then raise exception 'invalidVenue'; end if;
  end loop;
  if jsonb_typeof(new.payload->'photos') is distinct from 'array' then raise exception 'invalidPhoto'; end if;
  if jsonb_array_length(new.payload->'photos') > 8 then raise exception 'invalidPhoto'; end if;
  for item in select value from jsonb_array_elements(new.payload->'photos') loop
    if jsonb_typeof(item) is distinct from 'string' or item #>> '{}' !~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?([/?#][^[:space:]]*)?$' then raise exception 'invalidPhoto'; end if;
  end loop;
  foreach field in array array['description','specialty','hours','parkingNotes','accessNotes'] loop
    item := new.payload->field;
    if jsonb_typeof(item) is distinct from 'object' then raise exception 'invalidVenue'; end if;
    foreach lang in array array['tr','de'] loop
      if jsonb_typeof(item->lang) is distinct from 'string' or length(item->>lang) > 10000 then raise exception 'invalidVenue'; end if;
    end loop;
  end loop;
  if new.status = 'published' then
    if coalesce(new.verification->>'status','') <> 'verified' or new.coordinates is null then raise exception 'verificationRequired'; end if;
    if jsonb_typeof(new.coordinates) is distinct from 'object' or jsonb_typeof(new.coordinates->'latitude') is distinct from 'number' or jsonb_typeof(new.coordinates->'longitude') is distinct from 'number' then raise exception 'invalidCoordinates'; end if;
    if (new.coordinates->>'latitude')::numeric not between 37.8 and 39.5 or (new.coordinates->>'longitude')::numeric not between 26 and 28.65 then raise exception 'outsideIzmir'; end if;
    foreach field in array array['name','address','district','googleUrl','moovitUrl'] loop
      if nullif(trim(new.payload->>field),'') is null then raise exception 'requiredFields'; end if;
    end loop;
    foreach field in array array['description','specialty','hours','parkingNotes','accessNotes'] loop
      item := new.payload->field;
      required := field = 'description' or (new.payload->>'kind' = 'restaurant' and field in ('specialty','hours'));
      if jsonb_typeof(item) is distinct from 'object' then raise exception 'translationsRequired'; end if;
      foreach lang in array array['tr','de'] loop
        if jsonb_typeof(item->lang) is distinct from 'string' then raise exception 'translationsRequired'; end if;
      end loop;
      if (required and (nullif(trim(item->>'tr'),'') is null or nullif(trim(item->>'de'),'') is null)) or
        ((nullif(trim(item->>'tr'),'') is null) <> (nullif(trim(item->>'de'),'') is null)) then raise exception 'translationsRequired'; end if;
    end loop;
  end if;
  return new;
end;
$$;
create trigger guard_venue before insert or update on public.venues for each row execute function public.guard_venue();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('venue-photos','venue-photos',true,10485760,array['image/jpeg','image/png','image/webp']);
create policy "Public venue photos" on storage.objects for select to anon, authenticated using (bucket_id = 'venue-photos');
create policy "Admin photo upload" on storage.objects for insert to authenticated with check (bucket_id = 'venue-photos' and public.is_admin());
create policy "Admin photo deletion" on storage.objects for delete to authenticated using (bucket_id = 'venue-photos' and public.is_admin());

-- Create the administrator in Auth without public signup, then run privately:
-- insert into public.admin_users(id) values ('YOUR_EXISTING_ADMIN_AUTH_USER_UUID');

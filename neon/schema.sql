create table if not exists public.properties (
    id uuid primary key default gen_random_uuid(),
    operation text not null check (operation in ('sale', 'rent')),
    category text not null,
    type text not null,
    title text not null,
    description text not null default '',
    price text not null,
    price_currency text not null default 'USD' check (price_currency in ('USD', 'ARS')),
    location text not null,
    map_address text not null default '',
    surface_total numeric(12, 2) check (surface_total is null or surface_total >= 0),
    surface_covered numeric(12, 2) check (surface_covered is null or surface_covered >= 0),
    details text not null default '',
    amenities jsonb not null default '[]'::jsonb check (jsonb_typeof(amenities) = 'array'),
    status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
    availability_status text not null default 'available'
        check (availability_status in ('available', 'reserved', 'sold', 'rented')),
    is_revalued boolean not null default false,
    apt_credit boolean not null default false,
    is_temporary boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (operation, category, title)
);

alter table public.properties
    add column if not exists price_currency text not null default 'USD'
        check (price_currency in ('USD', 'ARS')),
    add column if not exists availability_status text not null default 'available'
        check (availability_status in ('available', 'reserved', 'sold', 'rented')),
    add column if not exists map_address text not null default '',
    add column if not exists surface_total numeric(12, 2)
        check (surface_total is null or surface_total >= 0),
    add column if not exists surface_covered numeric(12, 2)
        check (surface_covered is null or surface_covered >= 0),
    add column if not exists is_revalued boolean not null default false;

update public.properties
set price_currency = 'ARS'
where price ~* '^(ARS|pesos?)([[:space:]]|$)';

create table if not exists public.admin_users (
    user_id uuid primary key,
    created_at timestamptz not null default now()
);

create index if not exists properties_public_listings_idx
    on public.properties (operation, status, category, created_at desc);

create table if not exists public.property_images (
    id uuid primary key default gen_random_uuid(),
    property_id uuid not null references public.properties (id) on delete cascade,
    storage_path text not null unique,
    alt_text text not null default '',
    sort_order integer not null default 0,
    created_at timestamptz not null default now()
);

create index if not exists property_images_property_order_idx
    on public.property_images (property_id, sort_order, created_at);

create or replace function public.is_property_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.admin_users
        where user_id::text = (select auth.user_id())
    );
$$;

grant usage on schema public to authenticated;
grant select, insert, update, delete
    on public.properties, public.property_images
    to authenticated;
revoke all on public.admin_users from authenticated;
grant execute on function public.is_property_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;

drop policy if exists "Authenticated users can read published properties" on public.properties;
create policy "Authenticated users can read published properties"
    on public.properties
    for select
    to authenticated
    using (status = 'published' or (select public.is_property_admin()));

drop policy if exists "Admins can insert properties" on public.properties;
create policy "Admins can insert properties"
    on public.properties
    for insert
    to authenticated
    with check ((select public.is_property_admin()));

drop policy if exists "Admins can update properties" on public.properties;
create policy "Admins can update properties"
    on public.properties
    for update
    to authenticated
    using ((select public.is_property_admin()))
    with check ((select public.is_property_admin()));

drop policy if exists "Admins can delete properties" on public.properties;
create policy "Admins can delete properties"
    on public.properties
    for delete
    to authenticated
    using ((select public.is_property_admin()));

drop policy if exists "Users can read images for published properties" on public.property_images;
create policy "Users can read images for published properties"
    on public.property_images
    for select
    to authenticated
    using (
        exists (
            select 1
            from public.properties
            where properties.id = property_images.property_id
              and (
                  properties.status = 'published'
                  or (select public.is_property_admin())
              )
        )
    );

drop policy if exists "Admins can insert property images" on public.property_images;
create policy "Admins can insert property images"
    on public.property_images
    for insert
    to authenticated
    with check ((select public.is_property_admin()));

drop policy if exists "Admins can update property images" on public.property_images;
create policy "Admins can update property images"
    on public.property_images
    for update
    to authenticated
    using ((select public.is_property_admin()))
    with check ((select public.is_property_admin()));

drop policy if exists "Admins can delete property images" on public.property_images;
create policy "Admins can delete property images"
    on public.property_images
    for delete
    to authenticated
    using ((select public.is_property_admin()));

create or replace function public.set_property_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists set_properties_updated_at on public.properties;
create trigger set_properties_updated_at
    before update on public.properties
    for each row
    execute function public.set_property_updated_at();

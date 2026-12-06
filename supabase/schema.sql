create table if not exists public.admin_users (
    user_id uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

create table if not exists public.properties (
    id uuid primary key default gen_random_uuid(),
    operation text not null check (operation in ('sale', 'rent')),
    category text not null,
    type text not null,
    title text not null,
    description text not null default '',
    price text not null,
    location text not null,
    details text not null default '',
    amenities jsonb not null default '[]'::jsonb check (jsonb_typeof(amenities) = 'array'),
    status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
    apt_credit boolean not null default false,
    is_temporary boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (operation, category, title)
);

alter table public.properties
    add column if not exists apt_credit boolean not null default false;
alter table public.properties
    add column if not exists is_temporary boolean not null default false;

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

grant usage on schema public to anon, authenticated;
grant select on public.properties, public.property_images to anon, authenticated;
grant insert, update, delete on public.properties, public.property_images to authenticated;
revoke all on public.admin_users from anon, authenticated;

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
        where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_property_admin() from public;
grant execute on function public.is_property_admin() to anon, authenticated;

alter table public.admin_users enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;

drop policy if exists "Public can read published properties" on public.properties;
create policy "Public can read published properties"
    on public.properties
    for select
    to anon, authenticated
    using (status = 'published');

drop policy if exists "Admins can read all properties" on public.properties;
create policy "Admins can read all properties"
    on public.properties
    for select
    to authenticated
    using ((select public.is_property_admin()));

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

drop policy if exists "Public can read images for published properties" on public.property_images;
create policy "Public can read images for published properties"
    on public.property_images
    for select
    to anon, authenticated
    using (
        exists (
            select 1
            from public.properties
            where properties.id = property_images.property_id
              and properties.status = 'published'
        )
    );

drop policy if exists "Admins can read all property images" on public.property_images;
create policy "Admins can read all property images"
    on public.property_images
    for select
    to authenticated
    using ((select public.is_property_admin()));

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

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'property-images',
    'property-images',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload property images" on storage.objects;
create policy "Admins can upload property images"
    on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'property-images'
        and (select public.is_property_admin())
    );

drop policy if exists "Admins can update property images in storage" on storage.objects;
create policy "Admins can update property images in storage"
    on storage.objects
    for update
    to authenticated
    using (
        bucket_id = 'property-images'
        and (select public.is_property_admin())
    )
    with check (
        bucket_id = 'property-images'
        and (select public.is_property_admin())
    );

drop policy if exists "Admins can delete property images from storage" on storage.objects;
create policy "Admins can delete property images from storage"
    on storage.objects
    for delete
    to authenticated
    using (
        bucket_id = 'property-images'
        and (select public.is_property_admin())
    );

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

-- After creating an Auth user for the administrator, add its UUID here:
-- insert into public.admin_users (user_id) values ('ADMIN-AUTH-USER-UUID');

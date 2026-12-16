create table if not exists public.admin_users (
    user_id uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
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

-- After creating the Auth user for the administrator, add its UUID here:
-- insert into public.admin_users (user_id) values ('ADMIN-AUTH-USER-UUID');

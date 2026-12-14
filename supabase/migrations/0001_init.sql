-- Control de Cumplimiento Tributario: esquema para Supabase (Postgres)
-- La app guarda "colecciones" de documentos JSON; se replica ese modelo en una sola tabla.

create table public.profiles (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  role       text not null default 'reader' check (role in ('reader','editor','admin')),
  created_at timestamptz not null default now()
);

create table public.docs (
  collection text not null check (collection in
    ('companies','tests','hallazgos','staging','reports','decl','prorrogas','feriados','evid')),
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index docs_data_cid on public.docs ((data->>'cid')) where collection in ('tests','decl','hallazgos');

-- Funciones de permisos
create function public.is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where user_id = auth.uid()) $$;
create function public.can_write() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where user_id = auth.uid() and role in ('editor','admin')) $$;

-- Auditoría de cambios
create function public.docs_touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); new.updated_by = auth.uid(); return new; end $$;
create trigger docs_touch before insert or update on public.docs for each row execute function public.docs_touch();

-- Perfil automático para usuarios invitados (las altas públicas deben estar desactivadas en Auth)
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin insert into public.profiles(user_id,email) values (new.id,new.email) on conflict do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.docs enable row level security;
create policy profiles_self on public.profiles for select using (user_id = auth.uid());
create policy docs_read   on public.docs for select using (public.is_member());
create policy docs_insert on public.docs for insert with check (public.can_write());
create policy docs_update on public.docs for update using (public.can_write()) with check (public.can_write());
create policy docs_delete on public.docs for delete using (public.can_write());

-- Tiempo real (la delete necesita la clave completa, que ya es la PK)
alter table public.docs replica identity full;
alter publication supabase_realtime add table public.docs;

-- Almacenamiento privado de capturas de evidencia
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencias','evidencias', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy ev_read   on storage.objects for select using (bucket_id='evidencias' and public.is_member());
create policy ev_insert on storage.objects for insert with check (bucket_id='evidencias' and public.can_write());
create policy ev_delete on storage.objects for delete using (bucket_id='evidencias' and public.can_write());

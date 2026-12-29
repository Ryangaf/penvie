create table public.registros (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fonte text not null check (fonte in ('tmdb','anilist')),
  obra_id text not null,
  titulo text not null,
  poster text,
  assistido_em date not null,
  nota numeric(2,1) not null check (nota between 0.5 and 5),
  resenha text check (char_length(resenha) <= 5000),
  reassistindo boolean not null default false,
  criado_em timestamptz not null default now()
);

-- Cada pessoa só acessa os próprios registros
alter table public.registros enable row level security;
create policy "dono" on public.registros for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.registros to authenticated;

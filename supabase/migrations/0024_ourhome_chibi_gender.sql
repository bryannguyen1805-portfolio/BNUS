alter table public.ourhome_chibis
  add column if not exists gender text not null default 'male' check (gender in ('male', 'female'));

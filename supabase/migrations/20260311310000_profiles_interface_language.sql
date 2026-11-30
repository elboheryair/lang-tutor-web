alter table public.profiles
  add column if not exists interface_language text not null default 'en';

alter table public.profiles
  drop constraint if exists profiles_interface_language_check;

alter table public.profiles
  add constraint profiles_interface_language_check
  check (interface_language in ('en', 'he'));

comment on column public.profiles.interface_language is
  'Website UI language (English or Hebrew). Distinct from selected_language (learning language).';
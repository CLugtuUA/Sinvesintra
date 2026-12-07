-- Persist the six-theme system's default visitor palette.
alter table public.site_settings
  add column if not exists default_theme text not null default 'visceral'
  check (default_theme in ('visceral', 'transcendent', 'abyss', 'ex-voto', 'phantasm', 'ethereal'));

update public.site_settings
set default_theme = case
  when default_environment = 'esoteric' then 'transcendent'
  else 'visceral'
end
where default_theme is null or default_theme not in (
  'visceral', 'transcendent', 'abyss', 'ex-voto', 'phantasm', 'ethereal'
);

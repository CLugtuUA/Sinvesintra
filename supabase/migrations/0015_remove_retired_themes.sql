update public.site_settings
set default_theme = case
  when default_environment = 'esoteric' then 'abyss'
  else 'ethereal'
end
where default_theme in ('transcendent', 'phantasm', 'psychedelic');

alter table public.site_settings
  alter column default_theme set default 'ethereal';

alter table public.site_settings
  drop constraint if exists site_settings_default_theme_check;

alter table public.site_settings
  add constraint site_settings_default_theme_check
  check (default_theme in ('visceral', 'ethereal', 'abyss', 'ex-voto'));

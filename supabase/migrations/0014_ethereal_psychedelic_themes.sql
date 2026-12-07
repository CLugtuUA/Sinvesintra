alter table public.site_settings
  alter column default_theme set default 'ethereal';

alter table public.site_settings
  drop constraint if exists site_settings_default_theme_check;

alter table public.site_settings
  add constraint site_settings_default_theme_check
  check (
    default_theme in (
      'visceral',
      'transcendent',
      'abyss',
      'ex-voto',
      'phantasm',
      'ethereal',
      'psychedelic'
    )
  );

update public.site_settings
set default_theme = 'ethereal';

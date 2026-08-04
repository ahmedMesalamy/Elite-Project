import * as migration_20260804_161350_i18n_localization from './20260804_161350_i18n_localization';
import * as migration_20260804_182219_site_settings from './20260804_182219_site_settings';

export const migrations = [
  {
    up: migration_20260804_161350_i18n_localization.up,
    down: migration_20260804_161350_i18n_localization.down,
    name: '20260804_161350_i18n_localization',
  },
  {
    up: migration_20260804_182219_site_settings.up,
    down: migration_20260804_182219_site_settings.down,
    name: '20260804_182219_site_settings'
  },
];

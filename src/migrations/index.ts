import * as migration_20260804_161350_i18n_localization from './20260804_161350_i18n_localization';
import * as migration_20260804_182219_site_settings from './20260804_182219_site_settings';
import * as migration_20260805_140557_footer_copyright from './20260805_140557_footer_copyright';
import * as migration_20260805_142838_order_shipping from './20260805_142838_order_shipping';
import * as migration_20260805_155450_compare_at_price from './20260805_155450_compare_at_price';
import * as migration_20260805_163901_social_links from './20260805_163901_social_links';
import * as migration_20260806_011652_hero_image_and_brand_name from './20260806_011652_hero_image_and_brand_name';
import * as migration_20260815_165530_credit_url from './20260815_165530_credit_url';
import * as migration_20260816_190148_vercel_blob_storage from './20260816_190148_vercel_blob_storage';
import * as migration_20260819_221315_offers from './20260819_221315_offers';
import * as migration_20260819_234317_offers_popup_style from './20260819_234317_offers_popup_style';
import * as migration_20260821_180836_layout_options from './20260821_180836_layout_options';
import * as migration_20260821_191439_appearance_options from './20260821_191439_appearance_options';

export const migrations = [
  {
    up: migration_20260804_161350_i18n_localization.up,
    down: migration_20260804_161350_i18n_localization.down,
    name: '20260804_161350_i18n_localization',
  },
  {
    up: migration_20260804_182219_site_settings.up,
    down: migration_20260804_182219_site_settings.down,
    name: '20260804_182219_site_settings',
  },
  {
    up: migration_20260805_140557_footer_copyright.up,
    down: migration_20260805_140557_footer_copyright.down,
    name: '20260805_140557_footer_copyright',
  },
  {
    up: migration_20260805_142838_order_shipping.up,
    down: migration_20260805_142838_order_shipping.down,
    name: '20260805_142838_order_shipping',
  },
  {
    up: migration_20260805_155450_compare_at_price.up,
    down: migration_20260805_155450_compare_at_price.down,
    name: '20260805_155450_compare_at_price',
  },
  {
    up: migration_20260805_163901_social_links.up,
    down: migration_20260805_163901_social_links.down,
    name: '20260805_163901_social_links',
  },
  {
    up: migration_20260806_011652_hero_image_and_brand_name.up,
    down: migration_20260806_011652_hero_image_and_brand_name.down,
    name: '20260806_011652_hero_image_and_brand_name',
  },
  {
    up: migration_20260815_165530_credit_url.up,
    down: migration_20260815_165530_credit_url.down,
    name: '20260815_165530_credit_url',
  },
  {
    up: migration_20260816_190148_vercel_blob_storage.up,
    down: migration_20260816_190148_vercel_blob_storage.down,
    name: '20260816_190148_vercel_blob_storage',
  },
  {
    up: migration_20260819_221315_offers.up,
    down: migration_20260819_221315_offers.down,
    name: '20260819_221315_offers',
  },
  {
    up: migration_20260819_234317_offers_popup_style.up,
    down: migration_20260819_234317_offers_popup_style.down,
    name: '20260819_234317_offers_popup_style',
  },
  {
    up: migration_20260821_180836_layout_options.up,
    down: migration_20260821_180836_layout_options.down,
    name: '20260821_180836_layout_options',
  },
  {
    up: migration_20260821_191439_appearance_options.up,
    down: migration_20260821_191439_appearance_options.down,
    name: '20260821_191439_appearance_options'
  },
];

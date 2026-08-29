import * as migration_20260822_174053_initial_schema from './20260822_174053_initial_schema'
import * as migration_20260826_212534_governorates_and_cod_checkout from './20260826_212534_governorates_and_cod_checkout'
import * as migration_20260826_230412_collections_and_home_features from './20260826_230412_collections_and_home_features'
import * as migration_20260828_192204_contact_and_collection_styles from './20260828_192204_contact_and_collection_styles'
import * as migration_20260828_222358_carousel_motion_and_spotlight from './20260828_222358_carousel_motion_and_spotlight'
import * as migration_20260829_154536_carousel_card_size from './20260829_154536_carousel_card_size'

export const migrations = [
  {
    up: migration_20260822_174053_initial_schema.up,
    down: migration_20260822_174053_initial_schema.down,
    name: '20260822_174053_initial_schema',
  },
  {
    up: migration_20260826_212534_governorates_and_cod_checkout.up,
    down: migration_20260826_212534_governorates_and_cod_checkout.down,
    name: '20260826_212534_governorates_and_cod_checkout',
  },
  {
    up: migration_20260826_230412_collections_and_home_features.up,
    down: migration_20260826_230412_collections_and_home_features.down,
    name: '20260826_230412_collections_and_home_features',
  },
  {
    up: migration_20260828_192204_contact_and_collection_styles.up,
    down: migration_20260828_192204_contact_and_collection_styles.down,
    name: '20260828_192204_contact_and_collection_styles',
  },
  {
    up: migration_20260828_222358_carousel_motion_and_spotlight.up,
    down: migration_20260828_222358_carousel_motion_and_spotlight.down,
    name: '20260828_222358_carousel_motion_and_spotlight',
  },
  {
    up: migration_20260829_154536_carousel_card_size.up,
    down: migration_20260829_154536_carousel_card_size.down,
    name: '20260829_154536_carousel_card_size',
  },
]

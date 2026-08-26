import * as migration_20260822_174053_initial_schema from './20260822_174053_initial_schema'
import * as migration_20260826_212534_governorates_and_cod_checkout from './20260826_212534_governorates_and_cod_checkout'
import * as migration_20260826_230412_collections_and_home_features from './20260826_230412_collections_and_home_features'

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
]

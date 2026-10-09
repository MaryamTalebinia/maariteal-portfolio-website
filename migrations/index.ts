import * as migration_20261009_082917_initial_payload from './20261009_082917_initial_payload';
import * as migration_20261009_091841_project_slugs from './20261009_091841_project_slugs';

export const migrations = [
  {
    up: migration_20261009_082917_initial_payload.up,
    down: migration_20261009_082917_initial_payload.down,
    name: '20261009_082917_initial_payload',
  },
  {
    up: migration_20261009_091841_project_slugs.up,
    down: migration_20261009_091841_project_slugs.down,
    name: '20261009_091841_project_slugs'
  },
];

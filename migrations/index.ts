import * as migration_20261009_082917_initial_payload from './20261009_082917_initial_payload';
import * as migration_20261009_091841_project_slugs from './20261009_091841_project_slugs';
import * as migration_20261009_094037_mcp_oauth from './20261009_094037_mcp_oauth';
import * as migration_20261009_094808_content_editing from './20261009_094808_content_editing';
import * as migration_20261009_095650_official_mcp from './20261009_095650_official_mcp';
import * as migration_20261009_102915_project_rich_text from './20261009_102915_project_rich_text';
import * as migration_20261009_103833_project_pages from './20261009_103833_project_pages';
import * as migration_20261112_095945_blog_posts from './20261112_095945_blog_posts';

export const migrations = [
  {
    up: migration_20261009_082917_initial_payload.up,
    down: migration_20261009_082917_initial_payload.down,
    name: '20261009_082917_initial_payload',
  },
  {
    up: migration_20261009_091841_project_slugs.up,
    down: migration_20261009_091841_project_slugs.down,
    name: '20261009_091841_project_slugs',
  },
  {
    up: migration_20261009_094037_mcp_oauth.up,
    down: migration_20261009_094037_mcp_oauth.down,
    name: '20261009_094037_mcp_oauth',
  },
  {
    up: migration_20261009_094808_content_editing.up,
    down: migration_20261009_094808_content_editing.down,
    name: '20261009_094808_content_editing',
  },
  {
    up: migration_20261009_095650_official_mcp.up,
    down: migration_20261009_095650_official_mcp.down,
    name: '20261009_095650_official_mcp',
  },
  {
    up: migration_20261009_102915_project_rich_text.up,
    down: migration_20261009_102915_project_rich_text.down,
    name: '20261009_102915_project_rich_text',
  },
  {
    up: migration_20261009_103833_project_pages.up,
    down: migration_20261009_103833_project_pages.down,
    name: '20261009_103833_project_pages',
  },
  {
    up: migration_20261112_095945_blog_posts.up,
    down: migration_20261112_095945_blog_posts.down,
    name: '20261112_095945_blog_posts'
  },
];

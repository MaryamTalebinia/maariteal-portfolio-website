# Homepage social preview artwork

`sunset-hues.jpg` is a resized copy of Maariteal's existing **Sunset Hues Portrait** project cover (project 9).

Source: https://s7pjde2xhvzkjg8d.public.blob.vercel-storage.com/photo_2025-11-13%2019.07.09.jpeg

The original artwork is unchanged. This local copy is resized to 1052px high and embedded by `app/opengraph-image.tsx`, so social-image generation does not depend on an external image server or database. The full portrait is fitted without additional cropping.

Preview verification (local production build, no production database):

```sh
PORTFOLIO_PREVIEW_FALLBACK=1 JWT_SECRET="$(openssl rand -base64 32)" npm run build -- --webpack
PORTFOLIO_PREVIEW_FALLBACK=1 JWT_SECRET="$(openssl rand -base64 32)" npm run start -- --hostname 127.0.0.1 --port 3217
node --test tests/*.test.mjs
BASE_URL=http://127.0.0.1:3217 ARTIFACT_DIR=/Users/maariteal/.hermes/artifacts/link-preview node --test tests/link-preview.integration.mjs
```

The integration test checks actual rendered homepage metadata, the generated PNG, and preservation of a project-specific cover using the repository's explicit preview fixture.

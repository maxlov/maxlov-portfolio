# maxlov-portfolio

Welcome to my portfolio's repo!

## Documentation

A static portfolio site built with [Astro](https://astro.build) and deployed to GitHub Pages by GitHub Actions.

## Requirements

- **Node 22.23.4 or newer.** Astro 7 won't run on Node 20. Node 24 LTS is recommended, and `.nvmrc` pins it.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # output goes to dist/
npm run preview   # serves dist/
```
^ also how to test, do before pushing


## Content

All content is Markdown with frontmatter, kept under `src/content/`. The schema is in `src/content.config.ts`.

> Astro 7 requires the config at `src/content.config.ts`. The legacy location `src/content/config.ts` is no longer supported.

### Projects: `src/content/projects/<slug>.md`

| field        | required | notes                                                                 |
|--------------|----------|-----------------------------------------------------------------------|
| `title`      | yes      |                                                                       |
| `slug`       | yes      | becomes the URL: `/projects/<slug>/`                                  |
| `summary`    | yes      | shown on the card and in the meta description                         |
| `coverImage` | yes      | just the filename (`cover.png` → `./assets/<slug>/cover.png`), an Obsidian `"[[cover.png]]"` link, or any path containing `assets/` |
| `gallery`    | no       | list of image paths                                                   |
| `itchUrl`    | no       | adds an itch.io badge                                                 |
| `steamUrl`   | no       | adds a Steam badge                                                    |
| `otherUrls`  | no       | list of any other links; each becomes a badge labelled by site (GitHub, YouTube, … or the domain) |
| `tags`       | no       | list of strings                                                       |
| `videoId`    | no       | YouTube **ID** only (the part after `v=`), not the full URL. Replaces the cover image on the detail page |
| `videoUrl`   | no       | link to a self-hosted `.mp4` (e.g. `https://media.maxlov.dev/<slug>.mp4`). Replaces the cover image, using it as the poster; takes priority over `videoId` |
| `date`       | yes      | `YYYY-MM-DD`                                                          |
| `featured`   | no       | featured projects sort first on the landing page                     |
| `order`      | no       | number; overrides sorting — `1` shows first, blank uses the default  |

Put images in `src/content/projects/assets/<slug>/`. Astro optimizes them at build time. Don't commit video files; use YouTube embeds instead.

### Devlogs: `src/content/devlogs/<any-name>.md`

| field     | required | notes                                                         |
|-----------|----------|---------------------------------------------------------------|
| `title`   | yes      |                                                               |
| `date`    | yes      | `YYYY-MM-DD`                                                  |
| `project` | yes      | must match an existing project `slug`, or the build fails     |
| `tags`    | no       |                                                               |

Each project's page lists its devlog entries. `/devlogs/` lists all of them, newest first.

## Deploying

1. Push to a GitHub repo named `maxlov-portfolio`.
2. Go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Every push to `main` builds and deploys the site through `.github/workflows/deploy.yml`.

## Structure

```
src/
  content.config.ts        content schemas
  content/projects/        project .md files + assets/
  content/devlogs/         devlog .md files
  pages/                   index, projects/[slug], devlogs/index, devlogs/[slug]
  components/              ProjectCard, PlatformBadge, VideoEmbed, Gallery
  layouts/BaseLayout.astro
  styles/variables.css     design tokens; restyle from here
  styles/global.css        base element styles
```

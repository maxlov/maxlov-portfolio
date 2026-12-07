import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Markdown lives in src/content/{projects,devlogs}/ so an Obsidian vault can point there.
// Image paths in frontmatter are relative to the .md file, e.g. ./assets/my-game/cover.png
// Optional fields may be left blank (`itchUrl:`) — Obsidian templates do that, and YAML reads it as null.

const optional = <T extends z.ZodType>(schema: T) =>
  schema.nullish().transform((v) => v ?? undefined);
const list = <T extends z.ZodType>(item: T) =>
  z.array(item).nullish().transform((v) => v ?? []);

const tagAliases: Record<string, string> = {
  csharp: 'C#',
  fsharp: 'F#',
  cpp: 'C++',
  cplusplus: 'C++',
  dotnet: '.NET',
};
const tags = list(z.string()).transform((ts) =>
  ts.map((t) => tagAliases[t.toLowerCase()] ?? t),
);

// Image fields accept any of these, so you don't have to hand-trim paths:
//   cover.png                          → ./assets/<slug>/cover.png
//   "[[cover.png]]"                    → Obsidian link (type [[ in a property to pick a file)
//   C:\...\projects\assets\x\cover.png → anything containing assets/ is cut down to ./assets/...
//   ./assets/x/cover.png               → used as-is
const resolveImage = (value: unknown, slug: unknown): unknown => {
  // An unquoted [[x.png]] in YAML parses as a nested list: [["x.png"]]
  while (Array.isArray(value) && value.length === 1) value = value[0];
  if (typeof value !== 'string' || !value.trim()) return value;
  let p = value.trim().replace(/^!?\[\[|\]\]$/g, '').split('|')[0].replace(/\\/g, '/');
  if (p.startsWith('./') || p.startsWith('../')) return p;
  const i = p.lastIndexOf('assets/');
  if (i !== -1) return './' + p.slice(i);
  if (!p.includes('/') && typeof slug === 'string') return `./assets/${slug}/${p}`;
  return './' + p;
};
const resolveProjectImages = (data: unknown) => {
  if (!data || typeof data !== 'object') return data;
  const d = { ...(data as Record<string, unknown>) };
  d.coverImage = resolveImage(d.coverImage, d.slug);
  if (Array.isArray(d.gallery)) d.gallery = d.gallery.map((g) => resolveImage(g, d.slug));
  return d;
};

const projects = defineCollection({
  // The `slug` frontmatter field becomes the entry id (and the URL: /projects/<slug>/)
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z.preprocess(resolveProjectImages, z.object({
      title: z.string(),
      slug: z.string(),
      summary: z.string(),
      coverImage: image(),
      gallery: list(image()),
      itchUrl: optional(z.url()),
      steamUrl: optional(z.url()),
      // Any other links (GitHub, store pages, trailers…). Blank field or blank entries are ignored.
      otherUrls: list(z.url().nullish()).transform((urls) => urls.filter((u): u is string => !!u)),
      tags,
      videoId: optional(z.string()), // YouTube video ID, e.g. dQw4w9WgXcQ
      videoUrl: optional(z.url()),
      date: z.coerce.date(),
      featured: z.boolean().nullish().transform((v) => v ?? false),
      // Manual position on the landing page: 1 shows first. Leave blank for the default order.
      order: optional(z.number()),
      audience: list(z.string()).transform((as) => {
        const a = as.map((x) => x.trim().toLowerCase()).filter(Boolean);
        return a.length > 0 ? a : ['games'];
      }),
      softwareFeatured: z.boolean().nullish().transform((v) => v ?? false),
      softwareOrder: optional(z.number()),
      softwareSummary: optional(z.string()),
    })),
});

const devlogs = defineCollection({
  loader: glob({ base: './src/content/devlogs', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    project: reference('projects'), // must match an existing project slug — build fails otherwise
    tags,
  }),
});

export const collections = { projects, devlogs };

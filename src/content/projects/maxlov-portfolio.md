---
title: maxlov.dev
slug: maxlov-portfolio
summary: Static Astro site with Markdown content I edit in Obsidian then push for automated deploys to GitHub Pages.
coverImage: "[[cover.png]]"
gallery:
  - "[[obsidian-editing.png]]"
itchUrl:
steamUrl:
otherUrls:
  - https://github.com/maxlov/maxlov-portfolio
tags:
  - Astro
  - TypeScript
  - CI/CD
videoId:
videoUrl:
date: 2026-12-07
featured: false
order:
audience:
  - software
softwareFeatured: false
softwareOrder: 3
softwareSummary:
---
I had a few problems I wanted to solve:
I dislike writing inside HTML and constantly updating the file, and I wanted to just use my native notes application I use on all of my devices, obsidian. I also needed a portfolio for both game developer jobs as well as general software developer jobs, and I did not want to build two separate sites.
I kept the process of updating the site as simple as possible, I type in the notes page, or edit any css/html/astro files if needed, do one quick check with a local run, and simply push to git to deploy.

**Role:** Solo developer · **Stack:** Astro, TypeScript, CSS · **Hosting:** GitHub Pages, Cloudflare for video

## My Work
- Modelled projects and devlogs as Astro content collections with Zod schemas, so a typo in a project file fails the build instead of shipping a broken page.
- Made the content folder an Obsidian vault: frontmatter stays flat so it edits cleanly in Obsidian's properties panel, and image fields accept Obsidian `[[links]]`, bare filenames or full paths.
- Built one shared front-page layout used by both `/` and `/software/`, so the two sides keep the same formatting while each page only holds its own content.
- Set up GitHub Actions to build and deploy to GitHub Pages on every push to `main`.

Projects have an `audience` list plus separate placement fields for each side (`order`/`softwareOrder`, `featured`/`softwareFeatured`, and an optional `softwareSummary`). The shared layout filters and sorts by whichever side is rendering and takes the page-specific intro and about text through named slots.

---
title: Gallery Without End
slug: gallery-without-end
summary: Unity app that builds an endless art gallery from museum APIs, pulling public-domain artwork and its details at runtime into procedurally placed rooms.
coverImage: "[[cover.png]]"
gallery: []
itchUrl:
steamUrl:
otherUrls:
  - https://github.com/maxlov/GalleryWithoutEnd
tags:
  - Unity
  - CSharp
  - REST APIs
videoId:
videoUrl:
date: 2022-06-13
featured: false
order:
audience: [software]
softwareFeatured: true
softwareOrder: 2
softwareSummary:
---
Gallery Without End is a personal project: a gallery you can keep walking through, where every frame on the wall is a real piece of art fetched live from a museum's public collection, along with its title, artist and description.

**Role:** Solo developer · **Engine:** Unity 2021.3 · **Data:** The Met Collection API, Harvard Art Museums API

![Walking through generated gallery rooms](./assets/gallery-without-end/gallery_without_end.gif)

## My Work
- Designed a small API layer so the gallery doesn't care which museum the art comes from.
- Wrote clients for the Metropolitan Museum of Art and Harvard Art Museums APIs: request, parse JSON into typed models, then download the image.
- Filtered results down to public-domain works that actually have an image, with search-term support.
- Rate-limited requests with a coroutine queue so a room full of frames doesn't flood the API.
- Built a procedural room generator that attaches rooms at random doorways and checks for overlaps.

## Swappable art sources

Every picture frame, once spawned into the scene, asks a `BaseApiManager` for a piece of art. Each museum gets its own manager that knows that API's endpoints and JSON shape, and fills in a shared `ArtSO` data object. When the data arrives, the frame updates its image, text and frame size. Adding a new museum means writing one new manager; the frames, UI and rooms stay the same.

## Finding usable art
The Met's collection has hundreds of thousands of objects, but many aren't public domain or have no image. The client either picks random object IDs or runs a search (`hasImages=true` plus the search term), then checks objects until it finds a public-domain one, giving up after a fixed number of tries. Every 40 requests it pauses for a second to stay inside the API's rate limits.

## Request queue
Each room spawns several frames at once, and each frame needs at least two requests (data, then image). Instead of firing them all at once, requests go through a coroutine queue (based on Jackson Dunstan's `CoroutineQueue`) that runs one at a time, and frames fill in as their art arrives.

## Procedural rooms
Room prefabs have attach points (doorways) and collision probes. To add a room, the generator shuffles the prefabs, tries each against the open doorway in every orientation, and keeps the first one whose probes don't overlap existing geometry. If nothing fits, it caps the doorway with a wall. Art frames are enabled only after a room is placed, so requests are only made for rooms that exist.

## What I'd do next
- Move from coroutines to `async`/`await` with cancellation, so moving too far from a room cancels requests.
- Cache downloaded artwork and metadata between sessions.
- Make a more robust room generation system to make the experience feel more like a curated art gallery, with categories of art on display as well as rooms and hallways not for art added.

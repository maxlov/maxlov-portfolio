---
title: Phantom Fumes
slug: phantom-fumes
summary: Led a team of seven from game jam to Steam release, and built the Mind Palace deduction board and Mind Palace <-> Ink narrative tool connective systems.
coverImage: "[[maxlov-portfolio/projects/assets/phantom-fumes/cover.png]]"
gallery:
  - "[[gameplay_screenshot.png]]"
  - "[[mind_palace.png]]"
  - "[[project_board.png]]"
  - "[[story_audio.png]]"
  - "[[memory_setup.png]]"
itchUrl: https://maxlov.itch.io/phantom-fumes
steamUrl: https://store.steampowered.com/app/4976400/Phantom_Fumes/
tags:
  - Unity
  - CSharp
  - Git
date: 2026-12-02
featured: true
videoUrl: https://media.maxlov.dev/phantom_fumes_trailer.mp4
order: 2
---
Noir mystery visual novel, originally made for the  [Summer Slow Jams 2026: Mystery](https://itch.io/jam/ssjmystery) game jam, but after great feedback at the Portland Retro Games Expo we reworked the game to release on Steam.

## My Work
- Over three months led seven developers through brainstorming, initial game jam sprint, and through towards Steam release sprint.
- Built a room system to trigger story dialogue or interactive minigames to collect more clues and progress.
- Built a scriptable audio system for adding and tuning sound effects, triggered from code or Ink story tags.
- Designed an inventory puzzle system that syncs items with Ink story variables. Built a custom inspector so items and crafting recipes can be authored in the editor.
- Built a "Mind Palace", a noir style deduction board where players drag, organize, and connect memories. Correct links unlock new memories and advance the story.
- Each memory and the valid connection library live in ScriptableObject assets, so developers can add new deductions without touching code.
- Implemented drag-and-drop, snapping, and line drawing between nodes, with subtle color and audio feedback for correct and incorrect links.

![Connecting two memory nodes in the mind palace](./assets/phantom-fumes/new_connection.gif)

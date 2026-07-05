# Storytime With Sakshi - Project Context

## Project Overview
"Storytime With Sakshi" is a YouTube channel focused on creating YouTube Shorts featuring kids' stories, starting primarily with the Marathi language.

## Directory Structure
Instead of dumping all assets into global folders, we create a specific folder for each video project (e.g., `short_1_thirsty_crow`). 

Within each video folder, the standard structure is:
- `story_ideas/`: For storing concepts, themes, and outlines.
- `scripts/`: For final scripts in Marathi (and translations if needed).
- `images/`: For AI-generated or collected visual assets.
- `voiceovers/`: For audio files of narrations.
- `video/`: For the final rendered YouTube Shorts.

There is also a global `assets/` folder at the root for general channel assets (logos, intros, outros, background music).

## Agent Instructions & Skills
- The complete pipeline for producing a new video is codified as an agent skill. 
- You should activate and refer to the `youtube_shorts_workflow` skill (located in `.gemini/skills/youtube_shorts_workflow/SKILL.md`) when you begin a new project.
- Always use Marathi as the primary language for the final voiceover scripts unless specified otherwise.
- The default format is a YouTube Short (9:16 vertical aspect ratio).

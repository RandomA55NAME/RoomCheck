# RoomCheck: starter folder for Jom Bina build week

This folder holds **no code**. It has everything ILMUcode needs to build RoomCheck from scratch during 1–7 Dec:

| Folder | What's inside |
| --- | --- |
| `prompts/` | The prompts to paste into ILMUcode, one file per step, in order |
| `notes/` | The exact data (hotels, rooms, sizes) and room layouts the prompts refer to |
| `reference/` | Screenshots of the earlier prototype, showing what each screen should look like (folder removed on 5 Dec; still in the first commit's history) |
| `public/assets/` | All images the app uses (photos, textures, window views, world map) |
| `extras/` | The original HDRI file (not needed by the app; keep it out of GitHub) |

## How to use it

1. **1 Dec:** open this folder as the project in the ILMUcode app.
2. Open `prompts/01-setup.md`, copy the text in the box, and paste it into ILMUcode (model: **ilmu-glm-5.3**).
3. Check the result in the browser. If something is wrong, tell ILMUcode exactly what (file + what you see).
4. When it works, type **"Push it to GitHub."** (The first time, follow the GitHub video: device-code flow, then type "Done".)
5. Go to the next prompt file. Roughly 2 prompts per day.

## Tips from the ILMUcode videos

- Be specific: name the file and the goal.
- Sending a screenshot from `reference/`? Switch to **ilmu-glm-5.3-flash** (the text model can't see images), then switch back.
- It doesn't commit or push by itself. Always say "Push it to GitHub."
- Don't let it run `vim` or `git rebase -i`.
- Review what it changed before moving on.

## Day plan

| Day | Prompts |
| --- | --- |
| Mon 1 Dec | 01, 02, then deploy (03) |
| Tue 2 Dec | 04, 05 |
| Wed 3 Dec | 06, 07 |
| Thu 4 Dec | 08, 09 |
| Fri 5 Dec | 10, 11 |
| Sat 6 Dec | 12, 13, 15 (G Hotel rooms), 16 (extra tools) + test with your real person |
| Sun 7 Dec | 14 (polish, README, demo video) |We planned the idea, room data and layouts before the build week and tested a rough prototype. All code in this repo was written with ILMUcode during 1–7 Dec."
| Mon 8 Dec, before 12pm | Submit: live link, repo, 2-min video, who it's for + proof |

## Before you start

- Fill in `notes/who-its-for.md` with your real person.
- Your Discord rep should confirm: three.js allowed? Netlify OK? Reusing these images (made before 1 Dec) OK?

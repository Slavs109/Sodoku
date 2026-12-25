# Paper Town progression
Original dependency-free JS module for Puzzle Arcade (app-specific integration); bundled fonts remain covered by existing OFL notices. Artwork is original CSS-based geometric artwork, with native Unicode emoji decoration icons (no downloaded image assets). No network, telemetry, paid services or real-money mechanics.

Load `progression-core.js` in the parent and town iframe. It exposes `window.PuzzleProgress` and emits `puzzle-progress` after mutations. In Node, `require('./progression-core.js')` is a factory accepting Storage-like object, clock, notification callback. 

- `active()`: current profile snapshot with computed level and pet level; `profileList()`, `createProfile(name)`, `setProfile(id)`. Default ID stays "default", preserving legacy game save suffixes.
- `award(game, score, eventId?)`: genuine completion only; "classic" is normalized to "sudoku". Optional unique event ID prevents replay duplicates (bounded recent history). All balances virtual; XP progression has no gameplay level cap, within JS safe integer range.
- `calendar()`: local daily/weekly/season challenge games, deterministic numeric seeds, daily bonus and seasonal state, simulated CPU leaderboard. `claimWeekly()` claims top-three reward once.
- `campaignGoal()`: ordered target game for each chapter and seed; each correct completion advances. Individual campaigns expose total per-game wins and best scores. 
- `catalog`, `price(index)`, `equip(category,index)`: purchase and equip cosmetic options; `placement(profile,kind)`, `place(kind,tile,index)` (index=-1 clears), persistent house/garden arrangements restricted to owned items. `interactPet(action)` daily rest quota.
- `trophies()`, `exportBackup()`, `importBackup(text)`: validated versioned progression and scoped game saves; import replaces matching entries only and requires explicit restore in the UI. Does not back up unrelated storage.
- Town iframe launches via `{type:'puzzle-launch',game,seed?}` and profile changes via `{type:'puzzle-profile',profile}`. Parent must validate source window and use profile-scoped game keys. Seed use requires support by the receiving engine.

Evidence: 7 Node regression tests; mobile Chromium 360×640 touch purchase, placement and reload, pet interaction, profile create/switch, export and Spanish events without page errors/overflow. Android emulator verification follows shared release gates.

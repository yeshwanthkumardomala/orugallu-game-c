# Orugallu: The Last Empire

Chapter one, "The King's Stone". A third-person historical adventure set at the Thousand Pillar Temple, Anumakonda, in January 1163. Runs in the browser with Three.js and WebGL 2. English and Telugu.

## Play
- Easiest: open `Orugallu - The Last Empire.html` (delivered beside this project) in Chrome or Edge.
- From source: `npm install`, then `npm run dev`, then open the address it prints.
- `npm run build` makes `dist/` for a web server. `npm run build:single` makes the one-file version in `release/`.

## Controls (all can be changed in Settings)
| Action | Keyboard and mouse | Xbox / PlayStation |
|---|---|---|
| Move, look | WASD, mouse | Left stick, right stick |
| Light, heavy attack | Left click, F | X, Y / Square, Triangle (heavy also RT / R2) |
| Block (just in time = perfect block) | Right click | LB / L1 |
| Dodge, jump, sprint | C, Space, Shift | B, A, L3 / Circle, Cross, L3 |
| Use or talk | E | A or RB / Cross or R1 |
| Change weapon (sword, spear, bow, bare hands), lock on, herbs | Q, R, H | D-pad up, LT / L2, D-pad down |
| First-person view | V | Home button (many systems keep it for themselves) |
| Free camera to explore: Space up, C down, Shift faster | P | Keyboard and touch only |
| Pick up, put down (pots, baskets, stones, chests) | E | A or RB / Cross or R1 |
| Throw what you carry | Left click | X / Square |
| Climb a ledge | Jump while facing it | A / Cross |
| Walk quietly, throw a stone | X, G | R3, D-pad right |
| Bow: aim, loose | Hold right click, left click | LB + X / L1 + Square |
| Leap cut, side cut, sweep | Jump + light, dodge + light, dodge + heavy | the same |
| Grab and throw in a fight | G | D-pad right |
| Disarm | Perfect block, then heavy | the same |
| Lantern | L | Keyboard and touch only |
| Full screen | B, or the button in the menus | Keyboard and touch only |
| Shield bash, kick | Block + light, Block + heavy | the same |
| Training | K | D-pad left |
| Map, quest log, findings, pause | M, J, I, Esc | View for the map, Menu for the rest |

Clay pots break when thrown. The sword goes to the hip after a few quiet seconds and comes back when you attack or block. A **festival band** (dappu, dollu, tasha, sannai, nadaswaram) plays near the south wall of the court and on the fort street: press E beside them for another rhythm.

The camera follows Mouli by itself (Settings can turn that off). If the browser will not capture the mouse, just move it over the picture. **Explore freely** in the main menu opens the whole area with no mission.

**Warangal Fort (preview)** in the main menu loads a second place, walked as Rudrama Devi. No story or fighting there yet.

Touch: drag the left side to walk (further to sprint), drag the right side to look, buttons for the rest.

## Voices and languages
Choose Telangana Telugu, English or no voices in the main menu or Settings. The written language is chosen separately, and both languages can be shown together. The voices are computer-made (see `docs/ASSET_CREDITS.md`).

## Phones
On a touch screen the game chooses the Phone setting by itself: smaller textures, fewer people, 30 pictures a second. Settings has the size of the touch buttons. iPhones have no full-screen button for web pages; there, open the game's page in Safari and use Share, then Add to Home Screen.

## Folders
`src/core` engine parts, `src/world` place and materials, `src/characters` people and fighting, `src/game` story and rules, `src/ui` interface, `public/assets` packed models and textures, `tools` scripts that made every model, `tests` automatic play, `docs` research and design, `backup` the earlier 1289 game.

## Tests
With `npm run dev` running on port 5173: `python3 tests/play.py` plays the whole chapter, `python3 tests/checks.py` runs the smaller checks, `python3 tests/physics.py` checks loose things, falling, climbing and the band, `python3 tests/fort.py` walks the fort, `python3 tests/touch.py` checks the phone layout (needs Python Playwright).

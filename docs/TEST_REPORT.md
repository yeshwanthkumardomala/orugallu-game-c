# Test report, version 4, 24 December 2026

Tested in headless Chromium with **software graphics on a 2-core server**. Logic was tested by simulated time.

## Passed
- `tests/play.py`: an automatic player finished the whole chapter from New game to the end screen at skill 0, 0.4, 0.7 and 0.9, with 0 to 2 deaths and no console errors. Both answers to each of the two choices were taken.
- `tests/physics.py`: 16 of 16. Picking up, carrying, putting down, standing a pot on a chest, throwing and breaking, climbing, sheathing, a beaten fighter falling, and the band getting louder near, changing rhythm and fading with distance (sound levels were read by the program, not listened to).
- `tests/checks.py`: 25 of 25. Intro, simulated gamepad, key remapping, mouse capture refused (camera still turns, click still attacks), first person, free camera, stairs, walls, shrine threshold, continue after reload, and the one-file version opened from disk.
- `tests/fort.py`: 13 of 13 in the Warangal Fort preview: gates, stairs, wall, battlements, causeway, moat edge, shrine, carving tour, menus, first person.
- `tests/touch.py`: 5 of 5 on an 844 x 390 screen with simulated taps. All 15 buttons fit and none overlap.
- The four deities, both hall views and the main story and combat scenes were looked at in screenshots.
- Touch: joystick walking, attack button and camera drag with simulated touches at 844 x 390.
- English and Telugu menus viewed in screenshots.

- `tests/combat.py`: sword, spear, bow and bare hands take health from an opponent; the side health bar follows it; leap, side cut, sweep and grab connect; four opponent kinds fight back; the lantern, walking townspeople and spoken lines work. In the last full run one of 24 checks (heavy spear blow) failed because the opponent struck first; the blow landed in three separate traced runs, and the test now holds the opponent back.
- `tests/city.py`: 13 of 13 in the big city: out through all four gates, corner walls, the climb up Ekashila, a courtyard house, passers-by, two practice rounds.
- Training fight replayed with real mouse clicks at 144 steps a second: the partner's health fell 14 with every blow.

## Found and fixed
| Problem | Fix |
|---|---|
| The first training partner refilled his health every frame, so blows seemed to do nothing | Removed; he now loses health and only recovers when beaten |
| Running kept both hands on the chest (a fault of the recorded movement) | Arms drawn afresh, swinging opposite the legs |
| Bushes and grass grew through tents | Nothing grows inside any solid shape |
| Drums, pipes and straps sat at the wrong point of the body | Item origins corrected; straps fitted to each musician |
| Daylight showed through the joints of the court wall | Solid core added |
| Raiders' blows gave an invalid health value, so Mouli could not die | Damage setup corrected |
| Instant retry after defeat opened the pause menu | Late mouse-release event ignored |
| Raiders' tents and cage were buried | Ground levelled there |
| Wall reliefs and stair rails faced inward | Every solid is now checked when built |
| Sun leaked through roofs | Both faces of thin roofs now cast shadow |
| Inscription upside down | Corrected |
| Ctrl to dodge could close the tab with W | Dodge moved to C |
| Camera stayed fixed when the browser refused to capture the mouse | Plain mouse movement now turns it, and it follows Mouli |
| Cursor resting at the window edge spun the camera | Edge turning needs recent movement inside the window |
| Very quick taps on touch buttons could be lost | Tap now counts even if the finger has already lifted |
| The praying woman's head kept turning and her arms stuck out | Bones bent by hand are now restored every frame; new prayer pose |
| Daylight through joints in the hall ceiling and under the eave; folded stone at the shrine corners | Geometry closed and corrected |
| Version 3 only: Mouli's death crashed the game after the sheathing change | Corrected, then replayed with deaths |
| A pot beside a story character took the prompt | Story actions come first |
| Weak players stuck on the last opponent | Retry restarts the current wave and eases slightly |

## Not tested
- **Frame rate on any real graphics card, laptop or phone.** Version 2 is heavier than version 1 and its load was not re-measured.
- **Real controllers, phones or tablets.** Only simulated input was used.
- Firefox and Safari.
- How it sounds. The audio code ran without errors but nobody has listened to it.
- Real play time. The automatic player needs about 5 minutes because it never looks around or reads. The 15 to 30 minute target is an unmeasured estimate for people.

## Joined map, 24 December 2026 (headless Chromium, software rendering)

world 21/21, fort 13/13, city 13/13, combat 24/24, physics 16/16 (one test now starts from a level chest), checks 25/25, touch: no errors. A full computer playthrough of chapter one at skill .4 finished with no deaths. Not tested: real frame rate, real phones or controllers, Firefox, Safari, sound by ear.

Voices: 76 new clips (38 lines in Telugu and English). None missing and their lengths fit the text; nobody has listened to them.

## Day and night, animals, far places, Rudrama Devi's story, 24 December 2026 (headless Chromium, software rendering)

world 21/21, fort 13/13, city 13/13, combat 24/24, physics 16/16, checks 24/24 (the check of the one-file version was not run), reign 25/25, places: ramappa 22/22, ghanpur 8/8, laknavaram 13/13, pakhal 13/13; touch: no errors. Chapter one was played through by the computer at skill .4 with one defeat, before the far places were added. The highest quality setting was rendered in a small window with smaller shadow maps than it normally uses.

The fights in `reign` and `places` are settled by the test itself, so their difficulty for a real player has not been judged. Not tested: real frame rate, real phones or controllers, Firefox, Safari, sound by ear.

Voices: 76 new clips (38 lines in Telugu and English). None missing and their lengths fit the text; nobody has listened to them.

## Phone controls laid out again, 24 December 2026

touch 57/57 with simulated fingers on screens of 960x432, 844x390 and 667x375; checks 25/25; combat 24/24. Not tried on a real phone by us.

## After the outside review, 24 December 2026 (headless Chromium, software rendering)

An independent reviewer played the published game and ranked its faults. Fixed: the main menu did not fit a phone; Rudrama Devi's story, free play and the far places were never saved; New game erased the saved story without asking; night was too dark; her defeat text named Mouli; a lost graphics context came back without sunlight; the map was unreadable on a phone; notices covered play; the marker and the goals disagreed; the village had no houses and the country looked like desert; lessons went unnoticed.

`tests/keep.py` is new and covers these. All 22 pass. Its night check first failed because it measured ground lit by festival lamps; it now compares the upper half of the picture with noon. Also run: world 21/21, fort 13/13, city 13/13, combat 24/24, physics 16/16, checks 25/25, reign 25/25, places 22/22, 8/8, 13/13, 13/13, touch 57/57. Chapter one played through by the computer at skill .4 with no defeats. After these runs, night was darkened slightly and the speaking mouth made smaller; keep, touch, city, reign and world were run again after that.

The village houses are our own placing, not a record. Still open: heavy load on phones (first download about 42 MB, 500 to 600 draw calls in the city), a short first chapter. Not tested: real phones, controllers, real frame rate, Firefox, Safari, sound by ear.

## Made light, 25 December 2026 (headless Chromium, software rendering)

The player reported that the game hardly ran on a laptop. Causes found by measurement: about 28 texture reads per ground pixel, 15 per stone pixel and 34 for the two shadows; every material rebuilt whenever temple lamps switched on or off; music unpacked into memory at full rate; all people casting shadows at any distance; a slowness check that acted too late and ignored the slowest frames.

Same view of the temple on the lightest setting, 480 x 270: 2,348 ms a frame before, about 580 ms after, in software. These are comparisons, not real frame rates. Loading here fell from 20 to 28 s to about 10 s. The download is 31 to 33 MB on the light settings (42 MB before).

`tests/speed.py` is new (10 of 10): limits on what is drawn, no rebuilding between places, and help for slow machines. Also run after the change: keep 22/22, touch 57/57, world 21/21, fort 13/13, city 13/13, combat 24/24, physics 16/16, checks 25/25, reign 25/25, places 22/22, 8/8, 13/13, 13/13. Three playthroughs at skill .4 all finished, with 4, 2 and 2 defeats; two runs of the old version gave 2 and 1. The far version of the gates changed after these, and speed, checks and city were run again.

Not tested: any real graphics card, laptop or phone.

## Strength, food and a second outside review, 25 December 2026 (headless Chromium, software rendering)

New: Mouli has 160 health (100 before), 150 breath (100) and hits 30% harder. Ten food places at home and one at each far place restore both, and for four minutes add more strength. The cooks, stalls and their places are ours. The goddess shrines hold a dressed stone as a stand-in; the real images are not known to us.

A second independent reviewer found 15 faults; each was checked and mended: men stuck below raised floors, the horse key, empty shrines, faces lost in talks, a runner who surrendered by himself, a clock without meaning, neon cloth, water bright at night, unreadable tips, bodies before the camera, healing without eating, a horse's head in a roof, misplaced palm and priest, the boat pole, and untidy screens.

`tests/food.py` 20/20 and `tests/flaws.py` 16/16 are new. Also run: speed 10/10 (its city limit was first exceeded, and the far gates were made lighter), keep 22/22, touch 57/57, world 21/21, fort 13/13, city 13/13, combat 24/24, physics 16/16, checks 25/25, reign 25/25, places 22/22, 8/8, 13/13, 13/13 (a meal was added to these four because eating is now a goal there). After the last tuning of the chase, two playthroughs at skill .4 finished without defeat.

Not tested: real phones, laptops, controllers, sound by ear. The cooks have words but no recorded voice.

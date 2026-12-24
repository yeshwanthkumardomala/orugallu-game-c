# Test report, version 3, 24 December 2026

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

## Found and fixed
| Problem | Fix |
|---|---|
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

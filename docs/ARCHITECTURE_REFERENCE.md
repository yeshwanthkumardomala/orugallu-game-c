# Architecture reference

## The building in the model (metres, x east, z south)
Platform about 34 across and 1.15 high; hall floor 0.85 above it. Hall 14.7 square with pillars at 1.9, 4.35 and 6.9 from the centre lines; porch to z 11.9; shrine blocks centred 13.3 from the middle on west, north and east. Ordinary pillars are about 0.57 wide, the four central ones 0.68 and dark. The centre ceiling steps up in rotated squares to a hanging lotus. Every number is an estimate from photographs.

## How it is made
`tools/stone.py` holds the mouldings, `temple.py` the building, `sculpt.py` the statues (relief dancers are posed from dance capture), `build_site.py` everything around it. `bake.py` traces bounced sun and sky light in Blender Cycles and stores it on the stone, which is why the hall glows from the porch inward.

## Technical audit of the earlier game (`backup/`)
One HTML file with a hand-written renderer: attractive, but built from simple solids, no real skeletons, no collision library, no pathfinding, no gamepad menus, and little room to grow. Ideas kept: exploration, dressing true to the period, lamps, and Telugu. No code was reused.

## Engine choices
- **Three.js**, WebGL 2, with post-processing on medium and high.
- **Collision:** Rapier was evaluated. This world is upright boxes, posts, ramps and one height map, so a small purpose-built solver (`src/core/physics.js`) does the job, saves a large download, and is easy to test. It still moves everyone who walks.
- **Loose things and falling bodies:** Rapier (`src/core/rigid.js`) runs beside it for pots, baskets, stones, chests, broken pieces and beaten fighters.
- **Music:** six loops made offline (`tools/build_music.py`), decoded only when needed. The band's hands follow the audio clock.
- **Shadows:** buildings are drawn into one large shadow map only when the player reaches a new area; people get their own small one every frame.
- **Detail levels:** two for people, trees, boulders and the temple. Presets low, medium and high, plus automatic resolution.

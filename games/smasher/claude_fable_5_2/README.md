# Project Smasher — Claude Fable 5.2 edition

A toy on a sling, a wall of blocks, and real physics between them. The plan
for it was drawn with a ballpoint pen on a sheet of paper ("Project: Smasher",
a principle and a flow of four boxes), and the game is played on that sheet:
the floor and the wall behind are paper, everything written on them is pen,
and on the paper stand the toys and the blocks, as solid as they can be made.

## How it plays

The four boxes of the plan's flow are the game.

1. **Pick a toy.** Five real ones, each from one photo: a little alien, two
   racers, a hero and a dragon truck. They are the photos, cut free of the
   floor they stood on and raised into a relief, so each has a front that
   catches the light and turns like a solid thing.
2. **Set the blocks.** From 1 to 1000, and what they are made of: styrofoam,
   wood, concrete, steel or gold. A block is a cube of 20 cm, so its material
   says what it weighs: 200 g, 3.8 kg, 19 kg, 63 kg or 154 kg.
3. **Watch it build.** The wall is laid block by block where its outline was
   drawn. One block is there in half a second; a thousand take a little over
   five, coming faster and faster. A tap hurries it up.
4. **Smash.** Pull back anywhere on the picture and let go (or aim with the
   arrow keys and press Space). The further the pull, the faster the throw:
   half of the screen's shorter side is all of the sling, and all of the
   sling is several hundred km/h. A pull straight back goes at the middle of
   the wall's face, however hard it is; back and down goes higher up the
   wall and back and up lower, an eighth of a turn reaching its top or its
   foot, and a steeper pull down goes over it. The pen draws where the throw
   will go and how fast the toy will leave.

A toy at 800 km/h is in the wall three hundredths of a second after it was
let go, so time is shown as slowly as the eye needs: nothing near the wall
is seen moving faster than 30 m/s, the toy goes into the wall at 3 m/s for
half a second, and the end, when only a few blocks are still on the move,
runs a little faster than it happened. It is always the same physics,
fewer or more of its steps in a picture.

When everything has come to rest the smash is worth its points, and goes to
the rankings by itself.

## The physics

Everything is in SI units and to one scale, and nothing is tuned to look
right: the numbers below are all there is.

- **Rigid bodies** are [Rapier](https://rapier.rs)'s, in two dimensions,
  stepped 120 times a second with eight solver passes over stiff contacts.
  With fewer, or with Rapier's default soft contacts, a wall thirty courses
  high sags by ten centimetres and sways by itself; with these it stands
  within five millimetres of where it was built and falls asleep in under a
  second.
- **The faster, the shorter the steps.** Between two steps nothing near the
  wall may travel further than a quarter of a block, or blocks would pass
  through each other. So a step is as short as the fastest thing there needs
  it, down to a five-thousandth of a second: the alien at full speed is
  stepped 4800 times a second on its way into the wall, and a pile that only
  settles 120 times, as before. A shorter step is gone over fewer times
  (two at least) and its contacts are made stiffer by as much as its passes
  are shorter, so blocks give under a hard blow by a few centimetres and no
  more. Waking a sleeping wall with such steps moves no block by more than
  a few millimetres.
- **The stage ends** twelve metres before the wall and sixteen past it. A
  block that flies off it has nothing left in its way, so its flight is
  finished on paper, with the sums the engine would have done, and it lies
  where it comes down: that is the "furthest block" of a result, which can
  be hundreds of metres. Nobody waits for it to land.
- **Blocks** have the real densities of their materials (25, 480, 2400, 7850
  and 19300 kg/m³), and coefficients of friction and restitution to match.
  A wall is laid in courses, every second one set over by two fifths of a
  block, so the courses hold each other and no block's middle hangs in the
  air.
- **The toys** weigh what such toys would at the size they have here: 12 kg
  for the alien, 60 and 68 kg for the racers, 90 kg for the hero, 240 kg for
  the truck. Each collides with the convex outline of its own photo.
- **The sling is a spring**, and a strong one. Pulled all the way back
  (2.4 m) it holds 1.2 MJ, whatever lies in it, and gives that to the toy and
  to its own bands (30 kg at the pouch). So the alien leaves at 861 km/h, the
  racers at 588 and 563, the hero at 509 and the truck at 339, but the truck
  carries eight times the alien's momentum, and momentum is what moves a
  heavy wall. The speed grows with the pull and the energy with its square:
  a tenth of the pull is the throw of a hand. The stroke takes a quarter of
  the spring's period: 16 ms for the alien, 40 for the truck. (The first
  sling held 24 kJ and threw at 50 to 161 km/h; walls of concrete and
  heavier hardly noticed.)
- **The air** slows everything by half its density times the area a thing
  shows times the square of its speed (drag coefficient 1.05). For steel that
  is nothing; a block of styrofoam is slowed by more than a g at 10 m/s, so
  styrofoam flutters down where wood is thrown clear. The air also carries a
  twentieth of a styrofoam block's weight.
- **The pen's dots** are the same sums in the same steps, so the path that
  is drawn is the path the toy takes, to within a centimetre.

## The points

Every block that ends up more than half a block from where it stood scores
its weight in kilograms times the metres it was moved, ten at most. A
kilogram carried a metre is a point. So heavy blocks are worth more and move
less, a high wall has further to fall, and a light fast toy does other
things to a wall than a heavy slow one. Which wall and which toy score best
is left to be found out.

## A smash that plays itself

Add `?demo` to the address and the page builds a wall, pulls the sling and
lets go, over and over, each time with another toy and another wall. Nothing
of it is saved. `?demo&toy=hero&material=steel&n=40` begins with that one;
without `demo`, the same three set the plan the page opens with.

## Files

| File | What it does |
| --- | --- |
| `sim.js` | The rules and the physics without drawing: materials, toys, the wall, the sling, the air, one smash from the pull to the last block at rest, and what it is worth. Runs in Node as it does on the page. |
| `render.js` | The picture, with three.js: the paper and what the pen draws on it, the sling, the toys as reliefs of their photos, the blocks, dust and sparks, the camera. |
| `game.js` | The page: the plan, the wall going up, the pull, how fast time is shown, the result, both languages, sounds, `?demo`. |
| `records.js` | What a smash is and how two compare. The names it offers. The player's name, the records on this device, the shared board and the rankings panel are the site's own (`/js/rankings`). The board is `smasher/claude_fable_5_2` on the site's own service (`/api`), used only on whatthe.ai. |
| `toys.data.js` | What was measured on the toys' photos: sizes and outlines. Written by `scripts/smasher-toys.py`. |
| `art/` | The toys (`<toy>.webp`, `<toy>-relief.png`) and the materials (`<material>.webp`, `-n.webp`, `-r.webp`: colour, fine relief, roughness). |
| `lib/` | The two libraries, built by `lib/build.mjs`, and their licences. |

Tests: `node --test tests/smasher_claude.test.mjs`. They throw real toys at
real walls, with the same engine and the same steps as the page.

## Where the pictures come from

- **The toys** are photos, and nothing about them is drawn or generated.
  `scripts/smasher-toys.py` crops each photo to its toy, cuts the toy free of
  the floor with an open matting model (IS-Net, through the `rembg` package),
  estimates how far each part of it stood out with an open depth model (Depth
  Anything V2 Small), and measures its outline. The photos themselves are not
  in this repository; the script says which part of which photo it uses, and
  no crop reaches a person. The toys keep whatever their makers printed on
  them; the game gives them names of its own.
- **The materials** are computed by `scripts/smasher-textures.py`: growth
  rings, fibres and a knot for the wood, clouds of cement, sand and air holes
  for the concrete, brushing, mill scale and scratches for the steel, the
  beads of expanded polystyrene, the skin of cast gold. Each is seeded and
  repeats without a seam, and every block shows another part of it. A metal
  shows nothing of itself, only what is around it, and on white paper that
  would be white: so steel and gold mirror a studio of strip lights and dark
  boards (`#studio` in `render.js`), which lays a line of light across a
  wall and lets a block flash as it turns.
- **Sounds** are made on the spot: every material has its own voice.

Nothing is fetched from another site while the game runs.

## The libraries

- [three.js](https://threejs.org) 0.186 (MIT, `lib/THREE-LICENSE.txt`) draws.
- [Rapier 2D](https://rapier.rs) 0.21 (Apache-2.0, `lib/RAPIER-LICENSE.txt`)
  is the physics. It comes in two builds of the same code, one of which uses
  WebAssembly's SIMD instructions and gets through a collapsing wall about
  twice as fast. The game ships one script and both WebAssembly files, and
  takes the fast one where the browser can run it.
- The handwriting is Shantell Sans (SIL Open Font Licence), served from
  `/fonts`.

To build them again: `npm install`, then `npm run build:lib` in this folder.
The versions are pinned in `package.json`.

## What it asks of a device

A wall of a thousand blocks that comes down all at once is a thousand bodies
in contact, and a fast smash asks for up to ten steps of them in a picture
where a slow one asked for two. The page gives the physics nine
milliseconds of every picture: on a fast device that is enough, on a slow
one the fastest second of a big smash is seen slower than it was meant to
be, with the picture staying smooth. Nothing is skipped: every step is
computed either way.

English and German, chosen from the browser and switchable.

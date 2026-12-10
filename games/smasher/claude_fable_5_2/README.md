# Project Smasher — Claude Fable 5.2 edition

A toy on a sling, a wall of blocks, and real physics between them. The plan
for it was drawn with a ballpoint pen on a sheet of paper ("Project: Smasher",
a principle and a flow of four boxes), and the game is played on that sheet:
the floor and the wall behind are paper, everything written on them is pen,
and on the paper stand the toys and the blocks, as solid as they can be made.

## How it plays

The four boxes of the plan's flow are the game.

1. **Pick a toy.** Five real ones, each from one photo: a little alien, a
   hero, two racers and a dragon truck. They are the photos, cut free of the
   floor they stood on and raised into a relief, so each has a front that
   catches the light and turns like a solid thing. Each weighs what the real
   thing would: 40 kg, 100 kg, 800 and 900 kg, and five tonnes.
2. **Set the blocks.** From 1 to 5000, and what they are made of: styrofoam,
   wood, concrete, steel or gold. A block is a cube of 20 cm, so its material
   says what it weighs: 200 g, 3.8 kg, 19 kg, 63 kg or 154 kg.
3. **Watch it build.** The wall is laid block by block where its outline was
   drawn. One block is there in half a second; five thousand take a little
   over six, coming faster and faster. A tap hurries it up.
4. **Smash.** Pull back anywhere on the picture and let go (or aim with the
   arrow keys and press Space). How far the sling is pulled says how fast
   the toy leaves: all the way is the speed of sound, 1235 km/h, for every
   toy. A pull straight back goes at the middle of the wall's face; back and
   down goes higher up the wall and back and up lower. The two round buttons
   beside the count move the sling nearer to the wall or further from it,
   from 5 to 50 metres.

While the sling is pulled, a meter says how hard the blow will be: the
energy of the toy's motion, half its weight times the square of its speed.
It runs from a hundred joules to three hundred million, every step to the
right ten times as much and redder: a tap, a nudge, a thump, a bang, a
crash, and from ten million joules on, gigantic. Under it stands what the
toy weighs and, once the sling is pulled, what else has that much energy:
the alien at the speed of sound is a car at 200 km/h, the truck a goods
train at 87. When everything has come to rest, the result says the same in
a sentence, and what force it would have taken to stop the toy within one
block.

The energy is not all there is to a blow. The truck at 110 km/h has as much
of it as the alien at the speed of sound, and moves more of a wall with it,
because it brings eleven times the momentum.

A toy at the speed of sound is in the wall a few hundredths of a second
after it was let go, so time is shown as slowly as the eye needs: the toy
flies at 70 m/s at most, the moment it meets the wall runs at a tenth of
what follows, and after that nothing near the wall is seen moving faster
than 30 m/s. It is always the same physics, fewer or more of its steps in a
picture.

## The physics

Everything is in SI units, and nothing is tuned to look right: the numbers
below are all there is.

- **Rigid bodies** are [Rapier](https://rapier.rs)'s, in two dimensions,
  stepped 120 times a second with eight solver passes over stiff contacts.
  With fewer, or with Rapier's default soft contacts, a wall thirty courses
  high sags by ten centimetres and sways by itself; with these a wall of a
  thousand stands within five millimetres of where it was built, the
  largest (62 courses, 12 m high) settles by two centimetres, and both fall
  asleep in about a second.
- **The faster, the shorter the steps.** Between two steps nothing near the
  wall may travel further than a quarter of a block, or blocks would pass
  through each other. So a step is as short as the fastest thing there needs
  it, down to a twelve-thousandth of a second: a toy at the speed of sound is
  stepped 6860 times a second on its way into the wall, and a pile that only
  settles 120 times. A shorter step is gone over fewer times (two at least)
  and its contacts are made stiffer by as much as its passes are shorter.
  Blocks are rigid: under a five-tonne truck at the speed of sound, light
  ones are pressed into each other for a few thousandths of a second where
  real ones would be crushed.
- **A wall stands until it is hit.** The engine needs a second to find a
  large wall at rest, and until it has, every step costs as much as if the
  wall were moving. So the wall settles while its picture is being built,
  and when the toy is let go the wall is taken to be at rest, as it is:
  nothing has touched it yet.
- **Blocks** have the real densities of their materials (25, 480, 2400, 7850
  and 19300 kg/m³), and coefficients of friction and restitution to match.
  A wall is laid in courses, every second one set over by two fifths of a
  block, so the courses hold each other and no block's middle hangs in the
  air.
- **The toys weigh what the real things weigh**: the alien as much as a
  twelve-year-old, the hero as a grown man in armour, the racers as Formula 1
  cars (the least one may weigh was 800 kg in 2025 and is 768 kg in 2026,
  and a full tank adds about a hundred), the truck as a monster truck (4.5
  to 5.4 t). They are drawn at toy size beside blocks
  of 20 cm; to a wall it is the weight that matters. Each collides with the
  convex outline of its own photo.
- **The sling** has bands of rubber, which gets stiffer the further it is
  drawn: they pull with the cube of the pull, so the speed grows with its
  square. And it is strung to suit the toy, with as many bands as the toy is
  heavy, so that all the way back (2.4 m) is the speed of sound for any of
  them: 343 m/s, in air at 20 °C. So speed and weight can be tried apart:
  the same speed with a heavier toy is as much more energy as the toy is
  heavier, the same toy at twice the speed has four times the energy. At
  full pull the alien leaves with 2.4 MJ, the truck with 294 MJ.
- **The air** slows everything by half its density times the area a thing
  shows times the square of its speed (drag coefficient 1.05). For steel that
  is nothing; a block of styrofoam is slowed by more than a g at 10 m/s, so
  styrofoam flutters down where wood is thrown clear. The air also carries a
  twentieth of a styrofoam block's weight.
- **The stage ends** eight metres behind the sling, sixteen past the wall,
  and at a roof high above the picture. A block that flies off it has
  nothing left in its way, so its flight is finished on paper, with the sums
  the engine would have done, and it counts where it comes down: that is the
  "furthest block" of a result, which can be kilometres. Nobody waits for it
  to land.
- **The pen's dots** are the same sums in the same steps, so the path that
  is drawn is the path the toy takes, to within a centimetre.

## The points

Every block that ends up more than half a block from where it stood scores
its weight in kilograms times the metres it was moved, however many. A
kilogram carried a metre is a point. So more energy is more points, heavy
blocks are worth more and move less, and the most points are not where the
most blocks are: a truck sends 150 blocks of steel further than it sends
five thousand. Which wall, which toy and which speed score best is left to
be found out.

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

Every block touches its neighbours, and the engine solves all of those
contacts in every step, on one processor core: a wall of five thousand
standing blocks costs it about ten milliseconds a step, and a hard smash of
it some three and a half thousand steps. The page gives the physics nine
milliseconds of every picture and never fewer than one step, so the picture
stays smooth and a big smash is seen in slow motion: a thousand blocks play
at about the speed they were meant to, five thousand take half a minute.
Five thousand is the limit because beyond it single steps take longer than a
picture should (forty milliseconds at ten thousand), and the picture begins
to stutter. Nothing is skipped: every step is computed either way.

English and German, chosen from the browser and switchable.

# Glue It Wrong — Claude Fable 5.2 edition

Leo is four, and the front wheel of his toy motorcycle snapped off: the whole
front end, wheel, fork and mudguard in one piece. Before it is glued back
where it belongs, this game glues it on in the wrong places. It is built for a
four-year-old to play alone on a phone, and for a grown-up to chase a score.

## How it plays

- **The workbench.** The bike stands there without its front end, the wheel
  and a small yellow-and-black tube of super glue beside it. Tap a glowing
  spot and the wheel flies there by itself, and the tube with it. Then the
  tube waits to be squeezed: every tap is a squirt, a finger that stays down
  pours, and the glue sets a moment after the last finger has lifted. A
  finger that never left the spot squeezes as soon as the wheel has arrived,
  and for it the glue sets the moment it lifts, once it has squeezed as much
  as a tube gives that is left alone. A finger that lifts sooner was only
  slow to leave the spot, as small fingers are: that is a tap as well, and
  the tube waits for it with what has come out. Then the bike turns into
  whatever that makes it.
- **Wheel on top: a helicopter.** Hold to rise, let go to sink. Towers of
  blocks to fly over, lamps to dive under, balloons up high.
- **Wheel under the belly: a pogo bike.** The fork is a spring. Hold to
  crouch, let go to spring; left alone it hops by itself. Rubber ducks, a foam
  roller and a toy drum bounce it further.
- **Wheel on the front: the real motorcycle.** It comes last and is the big
  finish: hold for turbo and drive straight through towers of blocks, over two
  ramps, into one great tower full of stars. The front spot starts to glow
  once both wrong builds have been tried; before that the wheel hops there and
  back.
- After each wrong ride the wheel pops off with a boing and the bike is back
  on the workbench. A run is both wrong builds, in either order, and the
  proper fix. Its points go to the rankings.

## The rules it keeps

- **One finger.** Every ride has the same input: hold anywhere, let go. The
  glue takes a tap as well as a hold, anywhere on the picture. On a keyboard
  that is Space; 1, 2 and 3 are the three spots.
- **Nobody can lose.** Nothing stops the bike, every ride reaches its end, and
  a run nobody touches still finishes: after twelve seconds at the workbench
  the wheel picks a spot by itself, and a tube that has waited eight seconds
  for a finger squeezes by itself.
- **Nothing has to be read.** A hand shows where to tap, a finger shows what
  holding does, the headlight looks at the spot that is next. At the waiting
  tube a hand presses it, again and again, until a finger has done the same;
  from then on a ring around the glue runs down to the moment it sets, so it
  is plain that another squirt still fits in. A tap in the wrong place does
  something silly instead of nothing: the duck squeaks, the bike honks, the
  tube burps.
- **Any amount of glue is right.** A single squirt, and the wheel pops off
  early with a laugh. Far too much, and toys stick to the bike and trail
  behind it on a string of glue.
- **Each build looks different at a glance.** The bike is redrawn for each: a
  rotor on a mast, a spring leg under the belly, two wheels on the floor.

## For grown-ups

A star is 10 points, a golden one 50, a balloon 20, a smashed block 5.

- **Glue.** Just enough (the star on the gauge, 100 to 115 percent) doubles
  everything. Less and the wheel lets go before the gate; more and each stuck
  toy makes the bike heavier, though every toy that reaches the gate adds 100
  and the chain sweeps up stars the bike missed. A squirt is 16 percent and a
  held finger pours 75 percent a second, so six of the shortest taps are just
  enough, and so is a hold of about a second. After a tap on the spot the
  glue sets 0.8 seconds after the last finger lifted. A finger kept on the
  spot sets the glue by lifting from 72 percent on, which is what a tube
  gives itself when it is left alone. Lifted with less it was a slow tap and
  the tube waits, so one press on a spot never ends with less than a tap
  does. The least a finger can choose is a tap on the spot and one on the
  tube: 10 percent are on the wheel when it arrives, the squirt makes 26, a
  real finger stays a moment and makes about 30, and the wheel then lets go
  a little before half-way.
- **The line.** Stars taken one after the other build a line that counts up
  to three times with the helper and up to five times without it. The stars
  hang where a well-ridden bike flies; a bike left alone gets a quarter of
  them.
- **Turbo.** The tank lasts about three seconds and every smashed tower fills
  it a little. Blocks count double at turbo speed, so it is worth having some
  left for the great tower.
- **The helper**, on by default, reaches further for stars, lets the
  helicopter drift toward the next one and makes the tube wait a moment when
  the glue is just enough. Without it the same run is worth about half as much
  again.

## A run that plays itself

Add `?demo` to the address and a whole run plays hands-free, the same way
every time: wheel on top with just enough glue, wheel under the belly with far
too much, then the proper fix. Its finger stays on the spot until there is as
much glue as the plan says, so the tube never waits for it. It takes about 76
seconds and is not saved to the rankings.

- `?demo=belly:30,top:170` sets the order and the glue, in percent of just
  enough. Whatever is left out is filled in, and the front always comes last.
  A plan gets what it asks for, from 10 to 200: its finger lifts where the
  plan says and is never taken for a slow one, so `?demo=top:10` shows the
  drop that no finger can choose.
- `&wait` holds the run until the first key or tap, so that the sound is there
  from the first frame (a browser plays no sound before that).
- `&bare` leaves nothing on the picture but the game: no points, no bar.
- `&helper=0` plays without the helper.
- Escape goes back to the start card.

The run is the rules module stepped sixty times a second by a stand-in rider
(`autoplay` and `pilot` in `sim.js`), so the same address gives the same run,
star for star.

## Files

| File | What it does |
| --- | --- |
| `sim.js` | The rules without drawing: the glue, the three courses, a ride, a run, the stand-in rider and the plan a self-playing run follows. Fixed step, no randomness. |
| `render.js` | Draws the bike in its four shapes, the workbench and the playroom on one canvas. |
| `game.js` | Start card, the one finger, sounds and the little tune, finish card, both languages, `?demo`. |
| `records.js` | What a run is and how two compare. The names it offers. The player's name, the records on this device, the shared board and the rankings panel are the site's own (`/js/rankings`). The board is `glue_it_wrong/claude_fable_5_2` on the site's own service (`/api`), used only on whatthe.ai. |

Tests: `node --test tests/glue_it_wrong_claude.test.mjs`.

All drawing is done in code and all sounds are synthesised; there are no
image or audio files. The font is Fredoka (SIL Open Font Licence), served
from `/fonts`. The gold letters on the bike's checker stripe are the toy's
own; here they stand for Stick Wheels Anywhere Team. English and German,
chosen from the browser and switchable.

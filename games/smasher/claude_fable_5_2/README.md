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
   thing would: 40 kg, 100 kg, 800 and 900 kg, and five tonnes. The sixth is
   a fat mosquito of one gram, there to show what speed alone can do: it is
   modelled and not photographed, drawn as large as the toys, and the air
   takes it at the size of a real one.
2. **Set the blocks.** From 1 to 10,000, and what they are made of: styrofoam,
   wood, concrete, steel or gold. A block is a cube of 20 cm, so its material
   says what it weighs: 200 g, 3.8 kg, 19 kg, 63 kg or 154 kg.
3. **Watch it build.** The wall is laid block by block where its outline was
   drawn. One block is there in half a second; ten thousand take a little
   under seven, coming faster and faster. A tap hurries it up.
4. **Smash**, in two steps, so that each can be done with care.
   - *Aim.* A cross stands on the wall's face, and the picture shows the
     wall as large as it gets. A finger slides the cross up or down from
     wherever it touches (it is never under the finger) and lets go; a mouse
     clicks the place; the Up and Down keys move it half a block, and Space
     says that it stands. It can stand a little above the wall, for a throw
     that is to come down on it.
   - *Pull.* Back anywhere on the picture, and let go (or the Left and Right
     keys, then Space). Only how far counts: whatever the pull, the sling
     leans by itself as it takes to meet the cross, level for a fast throw
     and lobbed for a slow one. A tap instead of a pull goes back to the
     cross. A badge beside the hint says which step it is.

   How far the sling is pulled says how fast the toy leaves, for every toy
   alike: the shortest pull that throws is 1 km/h, all the way is ten times
   the speed of sound, 12,348 km/h, and every equal length of pull between
   them multiplies the speed by the same number. So the first half of the
   pull is for a careful hand (8 km/h at three tenths, 66 at half), the speed
   of sound lies at 78 hundredths, and from 93 on the throw is hypersonic:
   five times the speed of sound and more. The two round buttons beside the
   count move the sling nearer to the wall or further from it, from 5 to
   50 metres. The switch next to them strings the sling for light speed: see
   "The light-speed sling".

The seventh thing in the row of toys is not thrown at all: a tank that folds
up into a robot, with a cannon and two lasers of sound. See "The tank
robot".

While the sling is pulled, a meter says how hard the blow will be: the
energy of the toy's motion, half its weight times the square of its speed.
It runs from a hundred joules to forty thousand million, every step to the
right ten times as much: a tap, a nudge, a thump, a bang, a crash, from ten
million joules on gigantic, then colossal, monstrous and, from ten thousand
million on, earth-shaking, which is meant as it is said: that is the energy
an earthquake of magnitude 3.5 sends out, one that people feel. Under the
meter stands what the toy weighs and, once the sling is pulled, what else
has that much energy: the alien at the speed of sound is a car at 200 km/h,
the truck a goods train at 87, and the truck at ten times the speed of
sound is Concorde at 2030. Beside the toy the pen writes its speed, and
from the speed of sound on what that is called: supersonic, hypersonic, and
how many times the speed of sound (Mach). When everything has come to rest,
the result says the same in a sentence, and what force it would have taken
to stop the toy within one block.

The energy is not all there is to a blow. The truck at 110 km/h has as much
of it as the alien at the speed of sound, and moves more of a wall with it,
because it brings eleven times the momentum.

A toy at the speed of sound is in the wall a few hundredths of a second
after it was let go, and one at ten times that in three thousandths. So
time is shown as slowly as the eye needs: the toy flies at 70 m/s at most,
the moment it meets the wall runs at a tenth of what follows, and after
that nothing near the wall is seen moving faster than 30 m/s. A line under
the picture says how many times slower than life that is, and a tap or the
space bar hurries a long smash along. It is always the same physics, fewer
or more of its steps in a picture.

## The physics

Everything is in SI units, and nothing is tuned to look right: the numbers
below are all there is.

- **Rigid bodies** are [Rapier](https://rapier.rs)'s, in two dimensions,
  stepped 120 times a second with eight solver passes over stiff contacts.
  With fewer, or with Rapier's default soft contacts, a loose wall thirty
  courses high sags by ten centimetres and sways by itself; with these a
  loose wall of a thousand stays within five millimetres of where it was
  built, and one of 62 courses settles by two centimetres. The engine's
  contacts are springs, and what a stack gives grows with the square of
  its height.
- **The faster, the shorter the steps.** Between two steps nothing near the
  wall may travel further than a quarter of a block, or blocks would pass
  through each other. So a step is as short as the fastest thing there needs
  it, down to a 152,000th of a second: a toy at the speed of sound is
  stepped 6860 times a second on its way into the wall, one at ten times
  that 68,600 times, and a pile that only settles 120 times. A shorter step
  is gone over fewer times (two at least) and its contacts are made stiffer
  by as much as its passes are shorter.
- **The engine's clock.** Rapier lets nothing be faster than 400 m/s, as a
  guard against things that fly apart. Here things do fly faster, so for a
  throw above 181 m/s the engine is given a slower clock: it is told that
  every second lasts so many times as long (19 times for the fastest
  throw), and every speed, the pull of gravity, the drag of the air and the
  stiffness of contacts are given to it to match. What happens is the same;
  the engine only counts its time in a unit in which nothing is too fast
  for it, with room for what the toy hits to leave at twice the toy's speed.
- **Blocks and toys stay whole, at any speed.** That is the game's one large
  liberty, and it grows with the speed. Under a five-tonne truck at the
  speed of sound, real blocks would be crushed where these are pressed into
  each other for a few thousandths of a second. At five to ten times the
  speed of sound a real toy and the blocks it met would shatter, melt and
  in part turn to vapour: at Mach 10 every kilogram carries 5.9 million
  joules, several times what it takes to melt steel. What is right at any speed
  is what is counted: the energy and the momentum the toy brings, and where
  they go.
- **A block that nothing moves stands, and costs nothing.** Before the
  throw every block is held where it was laid, exactly, and is not the
  engine's business. What lets blocks loose depends on the toy. One that
  could move the courses it is about to meet, from end to end, faster than
  a tenth of a metre a second if they took all it brings, shakes the whole
  wall: a blow runs through blocks that touch as through a row of marbles,
  so from the moment such a toy is within reach every block is the
  engine's, the nearest first. Any other thing lets loose the blocks within
  its reach: those next to a thing that creeps, two blocks round a brisk
  one and one more for every doubling of its speed, and the courses above
  it, which are about to lose their footing. What the blocks beyond would
  have done is less than a millimetre. A loose block that has lain still
  for three tenths of a second, on the floor or on blocks that stand, with
  nothing moving in reach, stands again where it lies. So a wall of ten
  thousand that is only scratched is a matter of the blocks round the
  scratch, and a heap that has come to rest does not keep the engine busy.
  The tests throw the same toys both ways, held and with every block loose
  from the start: on the whole the two smash the same number of blocks.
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
- **The sling** is the one thing here that no workshop could build: with it
  a longer pull is not so many newtons more, it is so many times as fast.
  From the shortest pull that throws (a tenth of the full 2.4 m) to the
  full one the speed grows from 1 km/h to ten times the speed of sound
  (343 m/s, in air at 20 °C), by the same factor for every equal length:
  a tenth of the pull is 2.85 times as fast, a little under a quarter ten
  times. It pushes evenly from where it was let go to the fork, and it is
  the same for every toy. So speed and weight can be tried apart: the same
  speed with a heavier toy is as much more energy as the toy is heavier,
  the same toy at twice the speed has four times the energy. At the speed
  of sound the alien leaves with 2.4 MJ and the truck with 294 MJ; at ten
  times that, with 235 MJ and 29.4 GJ.
- **The air** slows everything by half its density times the area a thing
  shows times the square of its speed (drag coefficient 1.05). For steel that
  is nothing; a block of styrofoam is slowed by more than a g at 10 m/s, so
  styrofoam flutters down where wood is thrown clear. The air also carries a
  twentieth of a styrofoam block's weight. The mosquito, a gram behind a
  square centimetre, is the toy the air stops: let go at ten times the speed
  of sound, it is at a wall twelve metres off at under half of that.
- **The stage ends** eight metres behind the sling, sixteen past the wall,
  and at a roof high above the picture. A block that flies off it has
  nothing left in its way, so its flight is finished on paper, with the sums
  the engine would have done, and it counts where it comes down: that is the
  "furthest block" of a result, which can be kilometres. Nobody waits for it
  to land.
- **The pen's dots** are the same sums in the same steps and passes, so the
  path that is drawn is the path the toy takes, to within a few millimetres.

## The light-speed sling

A switch beside the sling's place (`Light speed`) strings it with bands of
light, and then the pull says which part of the speed of light the toy
leaves at: 0.01 % at the shortest pull (30 km a second, about as fast as the
Earth goes round the Sun), 99.9999 % at the full one, and every equal length
of pull multiplies the energy by the same number. Half the pull is 3 % of
light speed. The throw is a straight line: in forty billionths of a second
nothing falls.

The meter gets a scale of its own, nineteen powers of ten long, and compares
with electricity instead of traffic: a mosquito of one gram at 99 % of light
speed carries 5.5 × 10¹⁴ J, as much as all of Switzerland uses as
electricity in 23 hours (58.0 TWh in 2025, Swiss Federal Office of Energy);
the truck at the full pull, as much energy as the whole world uses in 536
years (592 EJ in 2024, Energy Institute). The energy is (γ − 1)·m·c², with
γ = 1/√(1 − β²): up to a tenth of light speed that is the ½·m·v² of the
other sling, and towards light speed it grows without end, which is why
nothing that weighs anything gets there.

Such a shot is at the wall before a block can move, so it is not the
engine's. `light.js` works it out on paper, and the page shows it as a film:

- **Slowed down** by as much as it takes to see the toy fly: twelve metres
  in a little over four seconds, which near light speed is a hundred million
  times slower than life. A stopwatch counts billionths of a second.
- **The hall goes dark**, as it would for a camera that fast, and what is
  seen is what glows by itself.
- **The toy is squeezed** along its way by the factor γ, as things near
  light speed are: seven times shorter at 99 %. The pen says how much. (This
  is where a thing is at one moment, not what a camera would photograph of
  it.)
- **A ring of light** leaves the sling with the toy and grows at the speed
  of light: at 99 % it is hardly ahead.
- **The air cannot get out of the way.** What the toy meets, it catches and
  takes along, losing speed and setting heat free so that energy and
  momentum come out right (Einstein's sums, not Newton's). It meets 1.2 kg
  of air for every square metre of its face on every metre: a mosquito more
  than its own weight on the way to the wall, so a slow one burns up like a
  shooting star and arrives with two fifths of its energy. Near light speed
  most of the air's atoms go through a thing as thin as a mosquito instead
  of stopping in it, and those that hit, hit so hard that nuclei merge or
  shatter: the strong nuclear force, which is quantum physics. The heat
  stays where it was set free as far as the toy is slow, and flies on with
  it as far as it is fast.
- **The wall** catches the toy block by block. A gram is stopped in the
  first block; a truck goes through a wall of 150 and takes most of its
  energy with it, out of the hall.
- **Heat set free that fast is a fireball**, which grows no faster than
  light and then as a blast in air does (Taylor's law: r⁵ ∝ E·t²/ρ). A block
  that takes up more heat than it takes to pull it apart into single atoms
  is plasma: 1.9 MJ for a kilogram of gold, 7.4 of steel, about 30 of
  concrete, 54 of wood, 71 of styrofoam (heats of formation of the atoms,
  from the tables). The other blocks are pushed by the blast, by
  C·√(ρ·E/r) for every square metre they show it, with C = ¼, and less
  beyond the distance ∛(E/p) at which a blast is spent; one that would leave
  faster than ten times the speed of sound is blown off the stage at once.
- **Then time runs faster and faster**, and what is left of the wall is
  handed to the engine with the pushes it got (`Smash.blast`), and falls as
  any wall falls. Where nothing is left, the fireball fills the picture.

Round that, the film is told the way films are, so that what the numbers
say can be felt. None of the following is physics, and none of it changes
what happens to the wall:

- **The sling charges** while it is pulled: the hall darkens round it, its
  bands shine, lightning runs along them and off the toy, and it hums,
  higher and more restless the further the pull.
- **A flash and a crack** as it lets go; sparks come off the toy all the
  way, and lightning plays round it and, at the last, ahead of it to the
  wall. The picture's edges are dark and close in with every beat of a heart
  that is heard under the flight, faster the nearer the wall is, with the
  ticking of a counter for radiation and a rush that climbs.
- **The moment before it arrives the film stands still** for four tenths of
  a second, and nothing is heard. Then the flash, a second ring of light
  round where the toy arrived (that one is physics: the light of that moment,
  spreading at its own speed), lightning, sparks off every block that turns
  to plasma, and a picture that shakes.
- **Where the fire fills the picture** what is heard turns dull and the ears
  ring, as after too loud a bang.
- **A burn stays on the paper** where the fire was, as wide as it got within
  what the sheet shows, until the next wall is built.

In truth nothing could be heard in forty billionths of a second, and no
microphone would be left to hear it. The sounds are in `lightsound.js`, all
made on the spot; they are weighted towards what a phone's small loudspeaker
can give, which is next to nothing below 200 Hz. (The two short sounds a
light-speed shot had before were almost wholly below that: its fireball lay
45 dB below full scale in the range from 250 Hz to 8 kHz, and 25 dB below
in all.)
`node scripts/smasher-sounds.cjs` renders a shot at the full pull without a
loudspeaker, through the chain the page plays into, and prints how loud each
part is; with a file name it writes the shot as a sound file to listen to.
As measured that way: in its first three tenths of a second the hit lies
12 dB below full scale (RMS), and 15 dB below in a phone's range, which is
eleven decibels over the last second of the flight; the moment before it is
silent; and the highest sample is about 2 dB under full scale, so nothing
is cut off. Whether they are good sounds, only ears can say.

Visitors who asked their device for less motion get the film without the
shaking, the sparks and most of the lightning, and with fainter flashes.

All of this is rules of thumb: good for which of ten it is, not for the
second digit. Nobody has thrown a gram at a wall at this speed. The result
says so, and such a shot is not ranked. What it shows in numbers: the speed,
the energy and what else is as much, how long the toy took to the wall, and
how many blocks are plasma, blown away, or still in place.

With the mosquito: at the shortest pull it nudges a wall of 150 gold blocks
and moves none; at 1 % of light speed it turns the block it hits to plasma
and knocks most of the others away; at 99 % nothing is left of that wall,
whatever it is made of.

## The tank robot

One of the family's toys is a tank that folds up into a robot. In the game
it is the one thing that is not thrown: choose it and it stands where the
sling stood, and drives up while the wall is built. It has two weapons, and
it may use them as often as it likes. The round is over when no block is
where it stood, and it is not ranked: there is no one throw to compare.

It is drawn after the toy and is no photo but a model, built in the page
itself from simple solids (`tankmodel.js`, some 9,500 triangles): a green
hull with tan patches, black tracks with seven white-ringed wheels a side, a
wedge of a turret with a window, a cannon with a red tip that glows, a strip
of blue light under the nose. Its hull is 4 m long, a little over half of a
real battle tank's (7.7 m for a Leopard 2), and it weighs what a real one
weighs: 60 tonnes (a Leopard 2 weighs 55 to 62, by version). In the engine
its hull is a box that nothing shifts, so what comes back at it bounces
off. It stands 5 m from its wall unless it is moved (the same two buttons,
5 to 50 m), and keeps that distance apart from the sling's.

A tap on the tank, or one of the two buttons beside the count (`Cannon`,
`Lasers`), folds it up or down, in a little under two seconds: the upper
shell swings up about its rear end and stands, what was its underside is a
chest, the front halves of the tracks come free as arms, a head slides out
of the nose, and the lower hull with the rear wheels stays on the floor as
feet. For the robot the hall goes dark, as it does for a light-speed shot:
its weapons are light.

### The cannon

Touch where the shell should hit, move if need be (a cross follows, on the
wall's face), and let go: it fires. On a keyboard the Up and Down keys move
the cross and Space fires. The barrel can be raised by 72° and lowered by
10°, about as far as a real one's, so the cross stops where the
cannon can no longer point. The next shell is loaded in a little over a
second.

The shell has a real one's figures. One of the rounds a 120 mm tank gun
fires at walls (the M830A1, by its maker's data sheet) weighs 11.4 kg and
leaves the muzzle at 1,400 m/s, four times as fast as sound. That is 11.2 MJ
of motion. It carries an explosive charge, taken here as two kilograms of
TNT, 8.4 MJ: a round figure of the right size, not one from a data sheet.
Together 19.5 MJ, "gigantic" on the meter: a goods train at 23 km/h.

In the engine the shell is a body like any toy, a dart half a metre long,
and what it knocks over it knocks over by the engine's rules. Six ten-
thousandths of a second after it first touches anything, its charge goes
off: by then its nose is a hand's breadth into a wall of wood, and a wall of
gold has stopped it, so it bursts at the wall's face, as such a round does.
The blast pushes every block away from it by the rule the light-speed
sling's fireball follows (`blastPush` in `sim.js`, held to `pushOf` in
`light.js` by a test): C·√(ρ·E/r) for every square metre, with C = ¼, and
less beyond ∛(E/p). A block of wood beside the shell leaves at 15 m/s, a
block of gold at 40 cm a second.

So what a shell does depends on what the wall weighs. Of 300 blocks, one
shell at the middle of the wall leaves 12 of wood standing, 45 of concrete,
125 of steel and 246 of gold, and a second one brings gold down to 107. The
last blocks standing are hard to tell from what lies about them, so once
only a twelfth of the wall is left (or a dozen blocks), those glow. The
engine's clock
runs as finely as the shell needs for the whole round (eight times slower
than the world's, as for any throw at 1,400 m/s), so a shot can follow a
shot while the last one's blocks are still in the air.

A shell is in a wall 5 m off in three and a half thousandths of a second.
It is shown
at 45 m/s at most, the moment it hits at a tenth of that, and what it
throws about as slowly as after a throw.

### The sound lasers

Hold a finger on the wall (or the mouse; or hold Space, with Up and Down)
and the robot's two arms point there: a blue beam and a magenta one, each
with a wave running along it, plaited where they meet. The first block in
their way trembles, glows, and is no block any more but sound: grains that
scatter in waves, a ring that widens, a note or two that rise. Then the
beams go on to the block behind it. What stood on a block that is gone
falls, by the engine's rules, and is knocked down as any block is.

What is real about this:

- **A laser of sound exists.** Physicists call it a saser, or a phonon
  laser: sound amplified the way a laser amplifies light. The real ones are
  smaller than a grain of sand and hum far above anything an ear can hear.
- **Everything rings at a pitch of its own**, as a glass does when it is
  tapped. For a block it is the note whose half wave is as long as the
  block: the speed of sound in the stuff, over twice 20 cm. Sound runs fast
  through what is stiff and light, by the root of stiffness over density:
  5,048 m/s in steel, 4,564 in wood along the grain, 3,536 in concrete,
  2,023 in gold, 490 in styrofoam (with 200, 10, 30 and 79 GPa and 6 MPa for
  their stiffness, as tables have them). So a block of steel rings at
  12,619 Hz, wood at 11,411, concrete at 8,839, gold at 5,058 and styrofoam
  at 1,225. The meter becomes a scale of pitch and shows which.
- **Sound at exactly that pitch makes a thing shake more with every wave**,
  until it gives: resonance. A singer can break a glass that way.

What is made up: that a beam could carry such sound through air and take a
block apart in hundredths of a second. One beam needs 0.024 s for a block
of wood and longer for what is heavier (by the fourth root of the density:
gold takes two and a half times as long); two beams on one block need half
the time. Both are always on the same block.

Every block that goes gives its note, four octaves lower than it rings so
that it is a note on any loudspeaker (wood at 713 Hz, steel at 789, concrete
at 552, gold at 316, styrofoam at 77): the block's own at half the wall's
height, lower ones lower and higher ones higher, an octave either way, along
a scale of five notes none of which sounds wrong with another. That part is
music, not physics. Each material has a voice: wood knocks like a bar of a
xylophone, concrete clacks, steel and gold ring, styrofoam squeaks. No more
than a dozen ring at once.

### What is counted

Under the picture stands how many blocks are still standing. A block is
down once it has been knocked more than half a block from its place, or has
become sound, and stays down wherever a later blast throws it. When none is
left the result says how many shells it took and what each brought, how
long the lasers were on and how many blocks became sound, and what pitch
the wall rang at. There are no points.

### What it sounds like

`tanksound.js` makes it on the spot, as every sound of the game is made:
the motor and the clatter of the tracks, motors that whine and a ratchet
while it folds, parts that lock with a clank, the robot coming on with
three notes, the cannon's crack and thump, the shell tearing past, its
charge going off, the lasers' hum that wobbles as the waves on the beams do
and bites while it cuts, and the blocks' notes.

Whoever wrote this cannot hear, so `node scripts/smasher-tank-sounds.cjs`
plays a round without a loudspeaker and measures it, through the chain the
page plays into, and again through a filter that lets through what a
phone's loudspeaker gives (250 Hz to 8 kHz). In that range the cannon's
first three tenths of a second lie at -18 dB and the shell's burst at -19,
the folding at -24, the lasers' hum at -29 and the lasers at work on wood
at -22, five notes of any material between -26 and -29, and the highest
sample of the whole round at about -2 dB: nothing is cut off. It fails if
the cannon is not the loudest thing, if the lasers at work are no louder
than the lasers idling, or if a material's notes are too faint for a phone.
With a file name it writes the round as a sound file. Whether it sounds
good is for ears to say.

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
of it is saved. `?demo&toy=hero&material=steel&n=40&kmh=6174` begins with that one, thrown
at that speed (the speed of sound unless it is said); without `demo`, the
first three set the plan the page opens with. `?demo&light=0.99` shoots with
the light-speed sling instead, at that part of light speed; `?light` alone
opens the page with that sling strung.

## Files

| File | What it does |
| --- | --- |
| `sim.js` | The rules and the physics without drawing: materials, toys, the wall, the sling, the air, one smash from the pull to the last block at rest, and what it is worth. Runs in Node as it does on the page. |
| `light.js` | The light-speed sling, without drawing: the speed and energy a pull gives, what the air and the wall take of it, which blocks turn to plasma, are blown away or pushed, and which moment of a shot its film shows when. |
| `lightsound.js` | What a light-speed shot sounds like: the sling charging, the launch, what is heard under the slow flight, the silence before the toy arrives, the hit, and the ringing of ears. Made from tones and noise on the spot. |
| `tank.js` | The tank robot without drawing: where its cannon and its arms are, what a shot brings, the pitch each material rings at, which block a beam meets first and how long it needs for it. |
| `tankmodel.js` | The tank robot as a thing to draw: its parts, its camouflage, its lamps, and how it folds from tank to robot. |
| `tanksound.js` | What it sounds like: driving, folding, the cannon, the shell, the lasers, and the note of every block that becomes sound. |
| `render.js` | The picture, with three.js: the paper and what the pen draws on it, the sling, the toys as reliefs of their photos, the blocks, dust and sparks, the camera; the dark hall of a light-speed shot with what glows in it, its lightning, and the burn it leaves on the paper; and the tank robot's shell, flash and beams, and what a block turns into. |
| `game.js` | The page: the plan, the wall going up, the two steps of a throw (the cross, then the pull), how fast time is shown, the film of a light-speed shot, a round with the tank robot, the result, both languages, sounds, `?demo`. |
| `records.js` | What a smash is and how two compare. The names it offers. The player's name, the records on this device, the shared board and the rankings panel are the site's own (`/js/rankings`). The board is `smasher/claude_fable_5_2` on the site's own service (`/api`), used only on whatthe.ai. |
| `toys.data.js` | What was measured on the toys' pictures: sizes and outlines. Written by `scripts/smasher-toys.py`. |
| `art/` | The toys (`<toy>.webp`, `<toy>-relief.png`), the tank robot (`tank.webp`) and the materials (`<material>.webp`, `-n.webp`, `-r.webp`: colour, fine relief, roughness). |
| `lib/` | The two libraries, built by `lib/build.mjs`, and their licences. |

Tests: `node --test tests/smasher_claude.test.mjs`. They throw real toys at
real walls, with the same engine and the same steps as the page. The sounds
of a light-speed shot are measured by `node scripts/smasher-sounds.cjs`
(see "The light-speed sling"), the tank robot's by
`node scripts/smasher-tank-sounds.cjs` (see "The tank robot").

## Where the pictures come from

- **The toys** are photos, and nothing about them is drawn or generated.
  `scripts/smasher-toys.py` crops each photo to its toy, cuts the toy free of
  the floor with an open matting model (IS-Net, through the `rembg` package),
  estimates how far each part of it stood out with an open depth model (Depth
  Anything V2 Small), and measures its outline. The photos themselves are not
  in this repository; the script says which part of which photo it uses, and
  no crop reaches a person. The toys keep whatever their makers printed on
  them; the game gives them names of its own.
- **The mosquito** is the one toy that was never on the floor. It is built
  by `scripts/smasher_mosquito.py` from a few dozen simple solids (body,
  eye, sucking tube, two wings, six banded legs), lit as the photos are, and
  handed over as a photo ends up: a picture on a transparent ground, and how
  near each part of it is. `python scripts/smasher-toys.py --only mosquito`
  makes it anew and leaves the photographed toys as they are. A photo of a
  real one can take its place the same way the other toys came in.
- **The tank robot** is modelled after a toy of the family's, from photos
  that are not in this repository, and built in the page itself
  (`tankmodel.js`): nothing of the toy's own surface is used, and what its
  maker printed on it is left out. Its picture in the row of toys is one of
  that model, taken by `node scripts/smasher-tank.cjs`.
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

A wall that stands costs next to nothing, however large: ten thousand blocks
take less than a millisecond a step. What costs is blocks that are loose
and touch each other, all on one processor core: on the computer this was
measured on, about two milliseconds a step for every thousand of them, and
three where the steps are long and gone over eight times. A hard smash of a thousand
blocks is some three thousand steps and plays at about the speed it was
meant to. A hard smash of ten thousand is five to seven thousand steps, of
up to twenty milliseconds each while most of the wall is in the air, so it
is seen in slower motion than was asked for: the line under the picture
says how slow, and a tap hurries it along.

The page gives the physics nine milliseconds of every picture and never
fewer than one step; where a smash falls behind for half a second it gets
twenty, and the picture is drawn less often instead. Nothing is skipped:
every step is computed either way. Two things the engine's wrapper does
are left out because they cost more than the physics of a standing wall:
its housekeeping after every step, which asks about each body in turn, and
any change to the unit of length the engine works in, which makes it look
for contacts between blocks that are nowhere near each other.

The film of a light-speed shot costs no physics at all: it is drawn from a
few dozen numbers. Its fireballs are drawn over each other, and a phone has
to fill each of them in, so of a row that has grown together only every so
many are drawn: never more than a few over any one place, however large
they get. What is left of the wall afterwards is a smash like any other.

The tank robot is some sixty things to draw and one lamp more in the hall
(for the flash of its cannon and the light of its beams). A beam looks
through the blocks for the first in its way once for every block it takes
apart, forty at most in a picture: a few hundred thousand comparisons for
the largest wall, a millisecond or two.

English and German, chosen from the browser and switchable.

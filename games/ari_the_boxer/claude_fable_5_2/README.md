# Ari the Boxer — Claude Fable 5.2 edition

Ari is small, wears his hood up and boxes whatever is put in front of him.
The game shows him the way three photos did: from behind, both fists in the
air, and never his face. A lift holds a toy up in front of him, a bell
rings, and every tap is a punch. A fist can be held back first, and then it
lands as a power punch. Five toys come one after the other, and each is
boxed until it blows up. What counts is how fast.

## How it plays

- **The start.** The ring, Ari with his back to us, and the first toy on
  the lift. The five names put that toy on the lift to look at; left alone
  they take turns. A tap on the ring lets him box the air.
- **Start the fight.** A toy drops onto the lift, a drum and a chord say
  which round it is, and two seconds later the bell rings. From then on
  every tap is a punch: on a touchscreen the left half of the screen is his
  left fist and the right half his right; a mouse click is the next fist.
  On a keyboard, Space or Enter is the next fist, the left and right arrow
  keys (or A and D, or F and J) are one fist each.
- **A power punch.** A finger that moves down the glass after it has come
  down pulls that fist back: Ari holds it up behind his shoulder, and it
  gathers strength for as long as it is held, up to half a second, and for
  as far as it was pulled. Lifting the finger lets it go. Pulled a little
  it is a light punch, pulled far and held a hard one. A mouse does it by
  dragging down with the button held, a key by being held down. What the
  fist has gathered is seen on it: a glow, a flame of gold light that
  grows, small lightning, and a ring round it that closes as it fills. From
  half full the flame stands round all of him.
- **The toy.** Each punch leaves a dent where the fist lands and chips the
  paint there. Six times on its way down the toy gets visibly worse, and
  with the last punch it blows up. The next one arrives.
- **Box only.** One toy alone, as practice. It is not ranked.
- The cross or Escape ends a bout. A tab that is put away ends it too: a
  bonus should not run down while nobody looks.

Over the ring stand the toy's name and the round, a bar for what is left of
the toy with a mark for each of the six times it gets worse, the points,
and the toy's bonus running down. In his corner: how many punches in a row,
and the bar that fills until his fists catch fire.

## The rules

They are in `sim.js`, which draws nothing and looks at no clock: the page
says what time it is with everything it asks. The same taps at the same
moments always give the same bout, which is how the tests play whole bouts
and how a result is checked before it is listed.

| Toy | Punches it takes | Bonus at the bell | Gone after |
| --- | ---: | ---: | ---: |
| Racer No. 8 | 64 | 2,000 | 16 s |
| Off-roader | 86 | 3,000 | 21 s |
| Hot rod | 110 | 4,000 | 27 s |
| Monster truck | 136 | 5,000 | 33 s |
| Astronaut | 166 | 6,000 | 40 s |

- **Speed is the score.** A toy's bonus runs down evenly from the bell and
  is gone after the time in the table. Knocking the toy out banks what is
  left of it, and 500 on top, so nobody leaves a round with nothing. The
  most a bout could be worth is 22,500; no bout gets there, because a toy
  takes time however it is boxed.
- **Two fists.** A fist can be thrown again a ninth of a second after it
  was; the other one can follow six hundredths of a second after the first.
  Taps that come sooner are not punches. Two fingers in turn are therefore
  faster than one, up to about sixteen punches a second.
- **Combinations.** Punches no more than 0.8 seconds apart are a
  combination, and each punch in it is 2 % harder than the one before, up
  to 60 % after thirty.
- **Fire fists.** Every punch fills the bar in his corner. After forty his
  fists catch fire and hit twice as hard for four and a half seconds of
  boxing. They burn only while a toy is being boxed, so a fire lit on the
  last punches of one toy carries over to the next.
- **A toy that has outlasted its bonus tires.** From then on every punch is
  harder, up to five times as hard. There is nothing left to win by then,
  so this changes no score; it spares whoever taps slowly a long slog.
- **A power punch.** A fist that is held back gathers all it can hold in
  half a second, and no more than it was pulled back for: pulled a third of
  the way, it gathers a third. Let go, it is worth five plain punches times
  what it has gathered, and a fist that is full is worth six. With less
  than a tenth gathered it is no punch. It is part of a combination like
  any punch, however long it was held, burns like any punch, and fills the
  bar in his corner as the plain punches it is worth. While one fist is
  held back the other waits, so holding costs the taps that would have
  fitted into it: six punches' worth in half a second is twelve a second,
  and taps count up to sixteen. A fist can be held back while a toy
  arrives and let go on the bell.

A stand-in boxer (`autoplay` in `sim.js`) taps at a steady rate, both fists
in turn, or throws nothing but power punches, each held back until it has
gathered a given part of all it can hold. What that is worth:

| | Points | Seconds of boxing |
| --- | ---: | ---: |
| 2 taps a second | 2,500 | 162 |
| 3 | 7,203 | 105 |
| 4 | 11,208 | 78 |
| 5 | 13,777 | 60 |
| 8 | 17,196 | 36 |
| 10 | 18,258 | 29 |
| 12 | 19,133 | 23 |
| 16.6 (as fast as punches count) | 20,031 | 17 |
| power punches only, a quarter full | 17,789 | 32 |
| half full | 17,753 | 33 |
| full (58 punches) | 18,157 | 30 |

So power punches alone are worth about what nine or ten taps a second are,
to a boxer who lets go the moment a fist is full and pulls the next one
back at once. A hand is slower than that at both, and whoever taps five
times a second gains most from them. A result is checked against the least
time a toy can last (`leastTime`): a full power punch on the bell, then
taps as fast as they count.

## Ari

He is built in `ari.js` and nothing of him is a file. He is 91 centimetres
tall with his hood up, about 31,000 triangles, and looks the way the photos
show him: a grey marl hoodie with dark panels down the backs of its
sleeves, brown jogging trousers, bare feet, bare fists.

- His hood, hoodie and trousers are surfaces worked out point by point
  (`loft` in `make.js`), and the cloth is painted on canvases: marl, ribbed
  cuffs and hem, seams. The label on his left sleeve is a small star of his
  own.
- His sleeves and trouser legs are hoses that are bent anew for every
  picture, through shoulder, elbow and wrist, so an arm has no joints that
  show. Where the elbow is follows from where the fist is (two bones, one
  answer).
- Under the hood there is no face, only its shadow. The camera stands
  behind him and a little above, as someone grown-up would, and never goes
  round.
- A punch takes 65 thousandths of a second to arrive, and his whole body
  goes with it: the shoulder turns in, he leans and comes off his back
  foot, and the hood nods. Springs bring him back. Between punches he
  bounces on his feet; he flexes when a toy is done for, as in one of the
  photos, and throws both fists up at the end, as in another.
- While his fists burn he wears gloves of gold, and they trail flames.
- A fist that is held back is up behind his shoulder, his shoulders turned
  away with it, his weight on his back foot and his hood still on the toy;
  the fuller the fist, the more it shakes. Let go, it comes from there,
  takes a little longer to arrive, and all of him goes into it.

## The five toys, and how they break

Each toy is built in code (`toys.js`) after one of the family's own: a
racing car with the number 8, a red off-roader, a purple hot rod with its
engine in the open, a monster truck with teeth and pink tyres, and a white
astronaut with a red visor. They are shapes of their own, in the colours of
the real ones; nothing their makers printed on them is on these.

What a toy is made of and how it breaks is in `toykit.js`:

- **Dents.** Where a fist lands the bodywork is pushed in, by moving the
  points of its surface, and the paint there chips: the picture that is the
  toy's paint gets bare metal painted into it at that place.
- **Six times it gets worse.** At 14, 28, 42, 57, 72 and 87 % of what it
  can take. Each time parts come off, as each toy's own list says: an
  aerial or a mirror first, then lamps, bumpers, pipes, a wing, at last the
  wheels one by one, after which it sags to that side. Glass cracks first,
  a little more each time, and then bursts into splinters. What comes off
  flies up, lands in the ring, bounces and stays there until the next toy
  arrives.
- **Smoke from the third time, flames from the fifth**, and lamps that are
  still on begin to flicker. On the sixth something in it sounds an alarm.
- **The end.** It blows up: a flash, a ring of pressure, everything it
  still had flying off, a burn left on the plate. The picture holds its
  breath for a moment, shown at about a quarter of the speed.
- **The astronaut** is rubber: he wobbles longer, loses his aerial, his
  chest pack and his arms, and his visor cracks and bursts, behind which
  two small lights look out. He does not blow up. The tank on his back
  fires, he takes off, and fireworks go up after him.

The toys can be built and wrecked without a browser, which is what the
tests do.

## The ring

Drawn with three.js in `stage.js`: blue canvas with a star, three ropes, a
red and a blue corner, lamps overhead with their beams in the dust, and a
hall that is dark but for the lights of whoever is watching, out of focus.
Now and then a camera flashes there; the better the bout, the more of them.
The lift tips whatever stands on it towards Ari, so it can be seen over his
shoulder.

What is bright glows (a bloom pass), and one lamp throws shadows. A device
that cannot keep up gets fewer pixels first, then no glow, then no shadows;
`?plain` in the address starts without both. Where less motion was asked
for, the picture hardly shakes, nothing is shown slowly, and the flashes
are small.

**Nothing is brighter than 64 times white** (`BRIGHTEST` in `make.js`).
The glow is added from a buffer that holds 65,504 at most. A lamp that
stands close to chrome gives a glint brighter than that: the fire on the
hot rod's open engine did, in two pictures of five once it burned. A
graphics card writes such a point down as infinite, the glow spreads it
over half the screen, and what is infinite comes out black: the picture
flickered black in the third round. A software renderer writes 65,504
instead, which is why it did not show where the game was built. Every
surface and every point of light is now cut off where it is made, a fire's
light stands a hand above what burns and not in it, and the fire has a glow
of its own. Measured over the five toys, each boxed with taps and power
punches from its first punch to its end, the brightest point of any of
6,000 pictures is 92.

**What a fist has gathered** is drawn by `energy.js`, all of it light that
is added to the picture: two sprites for the glow, a flame without a
picture (two layers of noise that run upward eat at the edge of a drop, and
the edge is the brightest of it), five ribbons of lightning that are made
anew twenty times a second, motes that are drawn into the fist, a ring that
closes, the same flame round all of him, and a pool of light on the canvas.
Without the glow pass the picture is drawn straight onto the screen, where
light added to a bright canvas is white at once; there the flame, the glow
and the ring are laid over the picture instead, and stay gold.
Where a power punch lands, the star is larger, a ring goes out from it and
another across the floor, sparks of gold fly, the toy is dented deeper and
thrown about more, the camera is pushed in, and the picture is shown slowly
for a tenth of a second.

Everything that happens after a moment (words that leave the screen, a pose
that follows an explosion) is done by the frame after it is due, not by a
timer, and the picture is moved on in small steps where a frame took long:
a device busy drawing would otherwise fall behind the rules' clock.

## What it sounds like

Every sound is made on the spot from tones and noise (`sound.js`), with the
kit the Claude editions share:

- a fist through the air; what it lands on, different for sheet metal,
  plastic and rubber, looser the more battered the toy, and a little higher
  with every punch of a combination; a boom under it while his fists burn.
  A plain punch is a plain sound: a thump, the knock of the fist, and what
  the toy is made of
- a fist held back: a hum that climbs an octave and a half as it fills,
  the air around it, and a flutter that gets faster; three notes and a
  crackle when it is full
- a power punch: more air as it comes, and where it lands a boom that
  falls a long way, the same an octave up for a loudspeaker that cannot
  give the first, a crack on top, sharp crackles after it, the hall
  answering, and for a fist that was full thunder off the walls. All of it
  grows with what the fist had gathered, and the music makes room for it
- a note that climbs every ten punches of a combination, his fists catching
  fire and going out
- a groan each time a toy gets worse, glass, parts coming off and
  clattering over the canvas each time they bounce, the hiss of smoke, fire
  catching, the alarm
- the whistle of a toy on its way down and the thud of its landing, a drum
  and horns for the round, the bell, the explosion with the echo of the
  hall, the astronaut's tank firing, the rockets
- the people watching: a murmur all the time, a cheer for every toy
- points being counted up

**The music** is the game's own, written note by note in `sound.js`: a
fight tune in E minor over four bars (E minor, E minor, C, D and back by
way of B), 152 beats a minute, with an answer every second time round. It
goes up a semitone and four beats a minute with every toy. Before the bell
only drums and bass play; with his fists on fire the whole band does. The
start screen has a slow march that opens the same way, and the end a
fanfare.

The band writes its notes down a third of a second ahead and is asked for
them by every frame as well as by a timer, so a busy device does not make
it stumble. What leaves the kit's limiter is rounded off above two thirds
of full instead of being cut off flat by the loudspeaker. Measured on a
bout that boxes itself at seven taps a second, a second at a time: boxing
lies 19 to 24 dB under full, a second with a full power punch or a toy
blowing up in it 16 to 18, and the loudest peak of the bout stays just
under full.

## A bout that boxes itself

Add `?demo` to the address and a bout boxes itself, seven taps a second,
over and over; `?demo=12` taps that often. Every eleventh punch it holds a
fist back first, every other time until it is full. Nothing of it is
saved.

## Files

| File | What it does |
| --- | --- |
| `sim.js` | The rules, without a picture: the five toys, what a punch takes off, combinations, fire fists, power punches, the bonus, a bout from the first bell to the last toy. Runs in Node as it does on the page. |
| `records.js` | What a bout is as a record and how two compare. The names it offers. The player's name, the records on this device, the shared board and the rankings panel are the site's own (`/js/rankings`). The board is `ari_the_boxer/claude_fable_5_2` on the site's own service (`/api`), used only on whatthe.ai. |
| `make.js` | What the models are made with: surfaces worked out point by point, hoses, a two-bone arm, springs, pictures painted on canvases. |
| `ari.js` | Ari. |
| `toykit.js` | What a toy is: bodywork that dents and chips, parts that come off, the six times it gets worse. |
| `toys.js` | The five toys. |
| `fx.js` | Sparks, flakes of paint, splinters, smoke, flames, the star where a punch lands, parts that fly and bounce, explosions and fireworks. |
| `energy.js` | What a fist has gathered while it is held back, where it can be seen: glow, flame, lightning, motes, the ring that closes. |
| `stage.js` | The picture: ring, lights, crowd, lift, camera, and what happens when a punch lands. |
| `sound.js` | Every sound and the music. |
| `game.js` | The page: start screen, a bout, fingers and keys, what is written over the ring, the result, both languages, `?demo`. |
| `lib/` | three.js, built by `lib/build.mjs`, and its licence. |

Tests: `node --test tests/ari_boxer_claude.test.mjs`. They box whole bouts
with the page's own rules, with taps and with power punches, check records,
build Ari and have him hold a fist back and throw it, and build and wreck
his opponents.

## Where the pictures come from

- **Ari** is modelled after three photos of him from behind. The photos are
  not in this repository, and nothing of them is in the game: he is shapes
  and painted cloth.
- **The toys** are modelled after photos of five toys of the family's,
  which are not in this repository either. Each is a design of its own of
  the same kind and colours, without the lettering and marks of the real
  one.
- **The tile and the cover** are pictures of the game being played. The
  tile's moving picture is filmed by `scripts/moving-pictures.cjs`, picture
  by picture, because a ring with shadows and glow is too much to draw at
  speed on a machine without a graphics card.
- **Sounds** are made on the spot.

Nothing is fetched from another site while the game runs.

## The library

- [three.js](https://threejs.org) 0.186 (MIT, `lib/THREE-LICENSE.txt`)
  draws. To build it again: `npm install`, then `npm run build:lib` in this
  folder. The version is pinned in `package.json`.
- What is written over the ring is set in Anton (SIL Open Font Licence,
  `/fonts/OFL-Anton.txt`) and Hanken Grotesk, both served from `/fonts`.

## What it asks of a device

The picture is some two hundred things to draw: Ari is fifty-seven of them
and about 31,000 triangles, a toy forty to a hundred and 22,000 to 30,000
triangles, the rest is the ring. Moving it on by one frame took a third of
a millisecond on the computer this was measured on; bending his four hoses
and denting a panel are the larger parts of that. What costs is filling the
screen: shadows, the glow, and flames and smoke drawn over each other,
which is why those go first on a device that cannot keep up.

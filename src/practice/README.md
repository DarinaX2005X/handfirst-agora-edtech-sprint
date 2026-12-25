# Practices

A practice sees what the learner's hands do at home and tells them what it has really measured.
Pictures never leave the device: they are turned into points inside the browser and thrown away.
The library and its models come from our own address and are loaded when a practice begins.

To try them all in front of a camera, open `/practice-lab`.

## Which skills become practices

A skill becomes a practice when both are true: reading about it is not enough, because the hands
have to learn a rhythm, a hold or an order, and code can check a good part of it on things that
are in every home. `PRACTICES` in `info.ts` holds the ones that work.

| Skill | What the hands do, and on what | What code checks | What it cannot |
| --- | --- | --- | --- |
| **Chest compressions, adult** | Kneel, two hands in the middle of a firm cushion on the floor | Number, rate, every pause and its length. Straight arms, only from the front. By camera, or by a phone under the cushion (number, rate and pauses) | Depth, force, full release, the place on a real chest, breaths |
| **Chest compressions, child** | One hand, or two, on a smaller cushion | Number, rate, pauses, one hand or two | The same |
| **Chest compressions, baby** | Two thumbs on a rolled towel on a table, the camera close and level with the hands | Number, rate, pauses | The same, and how the fingers hold the back |
| **A full round with a defibrillator** | Thirty compressions, two sheets of paper as pads on the cushion, hands off for the shock, compressions again | The order, each pad on its place, a hand on the cushion before the shock, the time to the shock and back to compressions | Whether pads would stick to a real chest |
| **Pressure on a heavy bleeding** | Two hands press a folded towel on a cushion or on the own thigh | How long it is held, every time the hands let go, one hand or two | Force, and whether the bleeding would stop |
| **Choking, adult: back blows** | Five blows on a cushion that stands upright | Separate blows, their number, a real swing against a pat | Force, the exact place on a back, heel or flat of the hand |
| **Choking, adult: abdominal thrusts** | Five pulls on a cushion held in front of the belly | Number, sharp or slow, both hands together | Force, the exact place, the way inwards |

Not practices yet, because code would see too little: blows and pushes for a choking baby (the
doll hides the hands), and turning somebody onto the side (two bodies on the floor confuse the
model that finds people: in a film of it, it jumped between the two).

Skills that code can only time or ask about, and that a person mostly needs to read about. They
are lessons, and they do not become practices:

- Cooling a burn: twenty minutes of running water. Only the time matters.
- Stroke: what to look at and what to ask. It is knowledge and a phone call.
- A seizure: move things away, a cushion under the head, look at the clock.
- Low blood sugar, a nosebleed, fainting and raised legs, heat, cold, poisoning, an electric shock.
- Reaching out to somebody in the water: knowing not to jump in.
- Holding a head still after a fall: easy to do, only the patience is hard.
- An adrenaline pen: worth trying once with a marker pen on the thigh, but one minute teaches it.
- The call to the ambulance is trained by speaking, not with the hands. It has its own place.

Blows and thrusts are only ever given to a cushion, and compressions never to a healthy person.

## How well it measures

Nobody has done any of this in front of the code with a real cushion yet. What has been tried:

**Compressions, camera.** Films of nine or ten people with a free licence, from the front, from the side
and from obliquely above, on manikins, four of them over soft chest protectors. The compressions
were marked by eye on strips of the film, without the code. The points of 285 seconds are in
`films/`, and `films.test.ts` counts them again: of 164 compressions 5 are missed and 1 is
invented. The misses are at cuts of the films. The invented one is a man who lowers himself with both hands on
the chest. Moments agree to about 0.04 seconds, and the rate over ten or more compressions to 2 a minute.
In four more minutes of people who talk, wave and lay pads, nothing was counted.

These numbers are flattering in one way: most of the films were also used to find the rules. What
happened on films that were kept aside, before anything was changed because of them:

- The end of a film whose beginning was used, and five minutes without compressions: 6 of 10
  found, nothing invented. The four belong to two short pieces right after a cut.
- Five people from two other films, 26 compressions: 19 found, nothing invented. All six of one
  person seen from above were missed. The rule about the distance of the wrists was loosened after that, and now
  they are found.
- One more person, 16 compressions: 13 found, nothing invented. A fourth piece of that film, where
  the hands lie on both sides of the chest, was not counted, and it is left out here.

The same film made dark, small or blurred by us: 44 of 44 each time.

**Straight arms.** From the front, straight arms measured 163 to 173 degrees in four films. From the
side the same straight arms gave anything from 112 to 170, so from there the answer is "not sure".
No film shows clearly bent arms from the front: that they are noticed is only calculated.

**Compressions, phone.** Accelerations recorded on the chests of five patients during real
resuscitation, 16,108 compressions in four hours. Against a count made afterwards by another method:
97.8 to 99.9 % found, the rate over ten seconds within 0.1 a minute at the median. Outside the
marked periods 370 were invented in 96 minutes, 307 of them in one patient. The rules were adjusted
on the same recordings, so nothing was kept aside here. The sensor lay on the
chest. A phone under a cushion on a floor moves much less, and that is untried.

**Child.** The same films as for adults, with the same result. One hand alone is only calculated.

**Baby.** Close pictures of adult hands on a manikin: 29 of 33 found (three of the misses in a piece with only three
compressions), nothing invented in a minute of two talking hands. Two thumbs on a towel are untried.

**Defibrillator round.** The compressions as above. Pads, paper, hands off and the restart are only
calculated.

**Back blows.** One film with a trainer who strikes for real, two blows: both were counted, both
as real swings, and the rules were made on them. His hand reached 11 to 13 arm lengths a second; the hands of people who
talked mostly stayed below 6, and between them runs the border of a real swing. Everything else is
calculated. A person who talks and waves close to the cushion produces false blows, most of them gentle: eight in half a minute.
The speed in metres a second assumes an arm of 55 centimetres and sees only the movement across the picture.

**Held pressure and abdominal thrusts.** Only calculated. In a film of thrusts on a real person the
second body hid too much, and nothing was counted.

**Speed.** On an Intel Core 7 240H with its built-in graphics: 12 to 24 ms for a picture, 24 to 30
pictures a second in a worker, about 1 ms of the page's own time. A page with a full-screen shader
beside it stayed at 60 pictures a second, in a browser without a window. From the click to the first understood picture: 2 seconds with the files at hand.
Phones have not been measured.

### What a real person has to try

`/practice-lab` shows live what the code sees and saves the numbers of a run (no picture). Count
aloud, write the real number into the field and save. Most wanted, in this order:

1. Compressions on a soft and on a firm cushion, laptop on a chair or on the floor about two metres
   away, face and hands in the picture. From the front, then from the side. Once with bent arms.
2. The phone under the cushion: on a carpet, on a bare floor, on a folded towel.
3. The round with two sheets of paper that are lighter or darker than the cushion.
4. Five back blows, and five that are only pats.
5. One minute of pressure, letting go twice.
6. Thrusts, and compressions with two thumbs on a rolled towel.

A saved file can be played in the lab again. Put it into `films/` in the form of the others to
make a test of it.

## Using a practice on a screen

```ts
import { usePractice } from "@/practice/react";
import { say } from "@/practice";

const { practice, state } = usePractice("compressions", { video });
```

- `practice.start()` from a click. The state goes `asking`, `loading`, `placing`, `ready`, `doing`, `finished`, or `failed`.
- `state.trouble[0]` says why the code cannot see enough. `state.hint` is the one thing to say now. `state.step` is what is due.
- `state.readings` are the live numbers, the most important first. A value of `null` means "not known now".
- `practice.onEvent(...)` tells of every single compression, pause and step: hang sounds and marks on it.
- `practice.onSight(...)` runs for every picture and gives points for a drawing over the video. `push` follows the hands without delay, while a compression is counted about a quarter of a second after its deepest point. The first three are counted together, because one movement alone may be anything.
- `state.result` has the findings, and `notMeasured`: the screen must name these too.
- `say` has plain English for every code. `PRACTICES[id].tried` says what a practice was tried on.

What the learner has to do so that the camera sees enough: be alone in the picture, with face,
shoulders and both hands in it, and a light in front. For the baby only the hands, close.

Without a camera, play a recording:

```ts
const example = await loadExample("compressions"); // from "@/practice"
usePractice("compressions", { replay: example });
```

There is one for every practice except the baby's. They are calculated movements and say so in
`note`. The one of the compressions has a good stretch, one that is too fast, a pause, one that is
too slow with bent arms, and a good one.

The points are in the picture as the camera gives it, from 0 to 1. If the video is mirrored, mirror
the drawing too.

## Inside

`sources/` give numbers: the camera with a worker, the motion sensor, or a recording. `judges/` turn
numbers into what the learner did; they have no clock and no browser, so a recording always gives
the same result. `session.ts` joins the two. `computed/` calculates movements for tests and examples
(`npx tsx src/practice/computed/make.ts` writes the examples).

MediaPipe is held at 0.10.35 on purpose. From 1.0.0 on it reports its use to Google.

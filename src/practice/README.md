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
| **Pressure on a heavy bleeding** | Two hands press a folded towel on a cushion or on the own thigh | How long the hands stay on the place, every time they leave it, one hand or two | Force: the learner is asked. Whether the bleeding would stop |
| **Choking, adult: back blows** | Five blows on a cushion that stands beside the learner | Separate blows that end where the hand was laid first, their number, a real swing against a pat | Force, the exact place on a back, heel or flat of the hand |
| **Choking, adult: abdominal thrusts** | Five pulls on a cushion held in front of the belly | Nothing. The practice leads and gives the time, and the learner is asked at the end | Everything. In films of real people no thrust could be counted |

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

### Compressions, camera

**How it works.** A small grey copy of every picture shows how far each part of it has moved since
the last one. The parts that go down and up together are found by themselves, whatever they show.
The first three or four even pushes teach how strongly and how fast this person presses in this
picture, and the rest is measured against them and keeps adapting. The points of the body, which a
model finds, are the witness: they say whose movement it is and where the hands are.

**People nobody had seen.** Three sets of films were marked by eye and put aside before the code was
run on them. Each was run once, together with the older way of counting, which had fixed rules.
These are the first numbers, before anything was changed because of them.

| Unseen people | Compressions | New way | Fixed rules |
| --- | --- | --- | --- |
| **The camera stands still, shoulders and hands in the picture**: this is what the practice asks for | | | |
| First set: eight people in two Navy films | 47 | 16 missed | 20 missed, 1 invented |
| Third set: four people who press in an Air Force course, two more who only bend over or walk about | 33 | 6 missed | 14 missed |
| **The camera stands still, close to the hands, without the shoulders** | | | |
| Second set: a paramedic in a studio | 9 | 0 missed | 9 missed |
| Third set: five pairs of hands, four of them of the people above | 36 | 1 missed | 36 missed |
| **The camera is carried around, hands leave the picture, others stand in it** | | | |
| Second set: four firefighters and airmen | 164 | 83 missed, 4 invented | 139 missed, 8 invented |

What was corrected after the first two sets: the model of the body had been believed even where it
guesses, with hands outside the picture, a person seen from behind, or the doll taken for a person.
Now it may speak against a push only when the hands are clearly in the picture. When the hands have
left it or the camera moves, the practice says so at once and does not count.

Of the 6 that were missed in the third set, 2 belong to a woman of whom the film shows only two
pushes: with fewer than three nothing goes into the result. The other 4 are a man far away in the
picture who presses very gently.

**Films used for building.** 195 compressions of sixteen people: 3 missed, 1 invented. Always
leaving out the person who is tested while the settings are chosen, it is the same, and with the
fixed rules 16 and 1. Three quarters of the 256 settings that were tried give the same result, so
little hangs on their exact values. The way of counting itself was found on these films, so only the
unseen people above say what a stranger may expect.

**Nobody presses.** Five minutes of people who treat a wound, bandage, talk and wave: nothing is
invented.

`films/` holds the numbers of fourteen people, and `films.test.ts` counts them again.

**Straight arms.** From the front, straight arms measured 163 to 173 degrees in four films. From the
side the same straight arms gave anything from 112 to 170, so from there the answer is "not sure".
No film shows clearly bent arms from the front: that they are noticed is only calculated.

### Compressions, phone

Accelerations recorded on the chests of five patients during real resuscitation, 16,108
compressions in four hours. Against a count made afterwards by another method: 97.8 to 100 %
found, the rate over ten seconds within 0.1 a minute at the median. Outside the marked periods 381
were invented in 96 minutes, 313 of them in one patient. The rules were adjusted on the same
recordings, so nothing was kept aside here. The sensor lay on the chest. A phone under a cushion on
a floor moves much less, so the smallest movement that is believed was made four times finer, which
changed next to nothing on these recordings. Whether it is enough under a cushion is untried.

### The other practices

**Child.** The same films as for adults, with the same result. One hand alone is only calculated.

**Baby.** Films of hands close to the camera: two thumbs, two fingers and the heel of the hand on a
baby doll and on other dolls. Of 65 pushes 7 are missed, before it was 23. Nothing is invented in a
minute of two talking hands. The films were used for building. Two thumbs on a towel are untried.

**Defibrillator round.** The compressions as above. Pads, paper, hands off and the restart are only
calculated. Two limits are our own choice, because the guidelines give no number for somebody who
is alone: thirty seconds from the last push to the shock, and five from the shock to the next push.

**Back blows.** One film with a trainer who strikes for real, two blows. The first lands before his
hand has rested on the place, so only the second one counts now. In 10.6 minutes of people who
talk, wave and work with their hands 6 blows are invented, before it was 8 in half a minute.
Everything else is calculated. The speed in metres a second assumes an arm of 55 centimetres and
sees only the movement across the picture.

**Held pressure.** No film shows somebody who holds pressure for long. Hands that stay on a doll do
the same for the camera: a woman rests hers for five seconds and then lifts them by a few
centimetres, and both the moment and the hovering afterwards are told right; the hands of two men
stay for 7 and 38 seconds without one false "off". In four minutes of a man who talks with his
hands, they were taken for resting three times, for one to two seconds. Letting go and coming
back, and one hand, are only calculated. A camera sees that the hands stay, never that somebody
leans on them: the words say so, and the learner is asked.

**Several people around one cushion** (`createTeam`). No model is asked, only where the picture goes
down and up, so it does not matter who pushes. No film shows a real change between two helpers. One
was composed from two films, a man who presses on the left and a woman who takes over on the right,
while whoever does not press talks with his hands: 36 pushes, 1 missed and 1 too many, 2.40 seconds
without a push measured as 2.43, every side right. In 467 seconds of people who talk, bandage and
walk about nothing was invented. After every stop the next person is learned from four even pushes,
so the live clock of a pause runs about two seconds too long; the length told at its end is right.

**When the picture fails.** The video was paused, an answer of a worker was thrown away, and every
picture was held back, on purpose. In the first two cases the counting goes on by itself after 3 to
12 seconds on a busy laptop. When nothing comes for two seconds the practice says so, and after
twelve it gives up and says that too. With fewer than eight pictures a second it says that the
device is too busy, and calls nothing a pause. At the very start a device may hang for a moment
while the graphics get ready, so there "One moment" stays until this has lasted four seconds. With
the model held back on purpose, the screen spoke after 5.3 seconds at five pictures a second, and
after 4.4 without any.

**Speed.** On an Intel Core 7 240H with its built-in graphics: 12 to 24 ms for the model and 2 to 3
ms for the movement of the picture, each in a worker of its own, 24 to 30 pictures a second. The
movement is there from the first picture on, before any model has arrived. With the machine under
full load the first push of a film showed after 1 to 3 seconds; before, it was 37 to 40. Phones
have not been measured.

### What a real person has to try

`/practice-lab` shows live what the code sees and saves the numbers of a run (no picture). Count
aloud, write the real number into the field and save. Most wanted, in this order:

1. Compressions on a soft and on a firm cushion, laptop on a chair or on the floor about two metres
   away, face and hands in the picture. From the front, then from the side. Once with bent arms.
2. The phone under the cushion: on a carpet, on a bare floor, on a folded towel.
3. The round with two sheets of paper that are lighter or darker than the cushion.
4. Five back blows on a cushion beside you, and five that are only pats.
5. One minute of pressure, letting go twice.
6. Compressions with two thumbs on a rolled towel.
7. Two people at one cushion who take turns.

On a published site the lab answers "not found" unless `HANDFIRST_LAB=open` is set.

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
- `practice.onSight(...)` runs for every picture and gives points for a drawing over the video. `push` follows the hands without delay, while a compression is counted about a quarter of a second after its deepest point.
- The first movements come at once as `rep` with the quality "unsure", so that the learner sees that they are seen. As soon as the person is known, `recount` brings the true list up to then; replace yours with it, without a sound. When nothing follows, `recount` brings an empty list.
- `state.result` has the findings, and `notMeasured`: the screen must name these too.
- `say` has plain English for every code. `PRACTICES[id].tried` says what a practice was tried on.

What the learner has to do so that the camera sees enough: be alone in the picture, with face,
shoulders and both hands in it, and a light in front. For the baby only the hands, close.

Without a camera, play a recording:

```ts
const example = await loadExample("compressions"); // from "@/practice"
usePractice("compressions", { replay: example });
```

There is an example for every practice except the baby's and those that only lead. They are calculated movements and say so in
`note`. The one of the compressions has a good stretch, one that is too fast, a pause, one that is
too slow with bent arms, and a good one.

Several people around one cushion:

```ts
const practice = createTeam({ video }); // from "@/practice"
createTeam({ replay: computedTeam() }); // from "@/practice/computed/team", calculated, for a screen without a camera
```

Every `rep` has a `side` there, as the camera gives the picture. It never ends by itself.

Some practices can lead without watching (`way: "led"`): no camera, nothing to load, nothing measured.
`cue` is the moment for the next movement, the reading `turn` says which one is due, and it is not a
count. At the end `result.ask` is a question only the learner can answer. "Abdominal thrusts" has no
other way.

The points are in the picture as the camera gives it, from 0 to 1. If the video is mirrored, mirror
the drawing too.

## Inside

`sources/` give numbers: the camera with two workers (one for the models, one for the movement of the
picture), the motion sensor, a recording, or only the time. `judges/` turn
numbers into what the learner did; they have no clock and no browser, so a recording always gives
the same result. `session.ts` joins the two. `computed/` calculates movements for tests and examples
(`npx tsx src/practice/computed/make.ts` writes the examples).

MediaPipe is held at 0.10.35 on purpose. From 1.0.0 on it reports its use to Google.

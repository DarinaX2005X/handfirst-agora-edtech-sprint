# Practices

A practice sees what the learner's hands do at home and tells them what it has really measured.
Pictures never leave the device: they are turned into points inside the browser and thrown away.
The library and its models come from our own address and are loaded when a practice begins.

To try them all in front of a camera, open `/practice-lab`.

## Which skills become practices

A skill becomes a practice when both are true: reading about it is not enough, because the hands
have to learn a rhythm, a hold or an order, and code can check a good part of it on things that
are in every home. `PRACTICES` in `info.ts` holds them.

| Skill | What the hands do, and on what | What code checks | What the learner watches |
| --- | --- | --- | --- |
| **Chest compressions, adult** | Kneel, two hands in the middle of a firm cushion on the floor | Number, rate, every pause and its length, and from the front straight arms. By camera, or by a phone under the cushion (number, rate and pauses) | Depth, full release, the place on a real chest, breaths |
| **Chest compressions, child** | One hand, or two, on a smaller cushion | Number, rate, pauses, one hand or two | The same |
| **Chest compressions, baby** | Two thumbs on a rolled towel on a table, the camera close and level with the hands | Number, rate, pauses | The same, and how the fingers hold the back |
| **A full round with a defibrillator** | Thirty compressions, two sheets of paper as pads on the cushion, hands off for the shock, compressions again | The order, each pad on its place, a hand on the cushion before the shock, the time to the shock and back to compressions | That the pads stick to dry, bare skin |
| **Pressure on a heavy bleeding** | Two hands press a folded towel on a cushion or on the own thigh | How long the hands stay on the place, every time they leave it, one hand or two | That the whole weight leans on it. The practice asks at the end |
| **Choking, adult: back blows** | Five blows on a cushion that stands beside the learner | Separate blows that end where the hand was laid first, their number, a real swing against a pat | The place between the shoulder blades, the heel of the hand |
| **Choking, adult: abdominal thrusts** | Five pulls on a cushion held in front of the belly | Gives the time for every pull and asks at the end | Inwards and upwards, with force |

Other skills are lessons, because they are learned by looking, deciding or speaking: cooling a burn,
a stroke, a seizure, low blood sugar, a nosebleed, fainting, heat, cold, poisoning, an electric
shock, somebody in the water, a fall, an adrenaline pen, a choking baby, turning somebody onto the
side. The call to the ambulance is trained by speaking and has its own place.

Blows and thrusts are only ever given to a cushion, and compressions never to a healthy person.

## How it measures

**The movement counts.** A small grey copy of every picture shows how far each part of it has moved
since the last one. This takes a third of a millisecond, so every picture of the camera is used,
from the first one on. The parts that go down and up together are found by themselves, whatever they
show: a back, two arms, a cushion that gives way. The first three or four even pushes teach how
strongly and how fast this person presses in this picture. The rest is measured against them and
keeps adapting, and the pushes from before are added.

**The model is the witness.** A fan, a lamp and a cat go up and down as well, so nothing is counted, praised
or kept before somebody has been seen making the movement: the arms or the hands of a person go up and
down just like the parts of the picture that made the pushes, at the same place, with the hands below the
shoulders, in several looks one after another. The tracker runs ahead meanwhile, and its pushes come in
together as soon as that is known, also those from before the model had arrived. When no body can be seen,
hands are looked for alone, so the close view counts too. While nobody is there, the screen says how to sit
down, and goes on by itself when somebody comes.

The model also says whether the arms are straight, and it speaks against a push when the hands are too high
or apart: somebody who waves or claps in the rhythm of compressions is not counted.

**On a slow or busy device** nothing holds up the camera: the model works on the processor, beside the
page, and the graphics stay free for the picture. When it answers only a few times a second, each answer
is put to the moment at which its picture was taken. Such a look meets a push now at the top and now at
the bottom, so several are taken together with the height of the picture at the same moments, like a
wheel that is lit by flashes, and still say whether the body goes along. When the pictures of the
camera come seldom as well, the movement is measured in two steps, the second one from the place that
the first one has found. Below six pictures a second the practice says that the device is too busy, and
calls nothing a pause.

**When the picture fails** the practice helps itself: it starts the video or a lost worker again and
goes on counting. When nothing comes for two seconds it says so, at the very start after four, and
after twelve it offers another way to practise.

## How well it measures

### Compressions, camera

The camera stands still, as the practice asks for. When it moves, or the hands leave the picture,
the practice says so at once.

**People the code had not seen.** Films were marked by eye and put aside. These are the numbers of
the first time the code was run on them, beside a way of counting with fixed rules.

| People in films | Compressions | Counted | With fixed rules |
| --- | --- | --- | --- |
| Four people in an Air Force course, shoulders and hands in the picture | 33 | 27, none invented | 19 |
| Five pairs of hands from close by, without the shoulders | 36 | 35, none invented | 0 |
| A paramedic in a studio, from close by | 9 | 9, none invented | 0 |
| Eight people in two Navy films | 47 | 31, none invented | 27, 1 invented |

What the first films taught went into the code before the Air Force course was counted.

**The films the code was built with.** 194 of 195 compressions of sixteen people are counted, and
one is added. With each person left out in turn while the settings are chosen, 190 are counted and none
is added. Fixed rules counted 179 and added one.

**A busy device.** A film was played to the camera of the finished site while every core and the graphics
of the laptop were kept busy, so that of thirty pictures a second 12 to 28 were left, and of the looks
of the model one to ten. In seven runs 341 of 342 pushes were counted between the first and the last.

The films of the still camera on this page and those of the baby, by now all known to the code, in every
stretch of at least seven pushes:

| The model answers | Counted of 230 | Invented |
| --- | --- | --- |
| at every picture | 219 | 0 |
| ten times a second | 213 | 0 |
| five times a second | 216 | 0 |

**Nobody presses.** In more than seven minutes of people who treat a wound, bandage, talk and walk past
nothing is counted. The same for the test picture of a browser without a camera, a fan, a curtain, a lamp, a
cat and a film on a screen, all in the rhythm of compressions, in an empty room and beside people who talk:
21 films, in the practices with an adult, a child and a baby, with a model that looks thirty times a second
or twice.

`films/` holds the numbers of fourteen people, and `films.test.ts` counts them again, also with a model that
answers ten, seven and five times a second. `films/nobody` holds eight of the films without anybody, and
`nobody.test.ts` counts nothing in them. `npm run check:nobody` shows the finished site the test picture.

**Straight arms.** From the front, straight arms measure 163 to 173 degrees in four films. From the
side an elbow cannot be read, and the answer there is "not sure". A test with computed movements
bends the arms.

### Compressions, phone

Accelerations of 16,108 compressions, recorded in four hours on the chests of five patients during
real resuscitation: 97.8 to 100 % are found, and the rate over ten seconds is within 0.1 a minute at
the median. The rules were set with these recordings. The sensor lay on the chest there. A phone
under a cushion moves less, so there the code accepts a movement four times smaller.

### The other practices

**Child.** Counted like an adult's, on the same films. One hand is told from two, in a test with
computed movements.

**Baby.** Two thumbs, two fingers and the heel of the hand on a baby doll and on other dolls, close
to the camera, in the films it was built with: 60 of 65 pushes are counted, and in a minute of two
talking hands none.

**Defibrillator round.** The compressions as above. The pads, the paper, the hands off, the shock and
the way back are tested with computed movements. Thirty seconds from the last push to the shock and
five from the shock to the next push are our own choice for somebody who is alone; the guidelines ask
for as little time as possible.

**Back blows.** A blow counts when the hand has rested on its place first and then swings. A real one
of a trainer in a film is counted, and computed movements test the number, the pats and the place.
The speed in metres a second is worked out for an arm of 55 centimetres, across the picture.

**Held pressure.** Hands that stay are told from hands that lift, also with only three looks a second. In
one film a man rests his for 38 seconds without a break, and in another a woman lifts hers by a few
centimetres, and the moment is right to a tenth of a second. Letting go, coming back and one hand are tested with computed movements. The practice says
that the hands stay, and asks the learner whether he leaned on them.

**Several people around one cushion** (`createTeam`). The first one who is seen pushing opens the round,
and the fan, the lamp and the others above do not. From then on it counts by the movement of the picture
alone and lets the models rest, so it does not matter who pushes. In a change between two helpers that was put together from two
films, all 36 pushes are counted and one is added, 2.40 seconds without a push are measured as
2.43, and every side is right. In 467 seconds of people who talk, bandage and walk about nothing is
invented.

**Speed.** On an Intel Core 7 240H: 20 to 30 ms for a look of the model at a body, about 50 for two
hands, and 2 to 3 ms for a picture of the tracker with everything around it, each in a worker of its own.
The first push of a film is on the screen after 1 to 5 seconds.

### Adding a recording

`/practice-lab` shows live what the code sees and saves the numbers of a run, without any picture.
Count aloud, write the real number into the field and save. A saved file can be played in the lab
again. Put it into `films/` in the form of the others to make a test of it. On a published site the
lab answers "not found" unless `HANDFIRST_LAB=open` is set.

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
- `state.result` has the findings, and `notMeasured`: the screen tells the learner to watch these himself.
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

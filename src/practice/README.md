# Practices

A practice sees what the learner's hands do at home and tells them what it has really measured.
Pictures never leave the device: they are turned into points inside the browser and thrown away.

## Which skills become practices

A skill becomes a practice when both are true: reading about it is not enough, because the hands
have to learn a rhythm, a hold or an order, and code can check a good part of it on things that
are in every home. `PRACTICES` in `info.ts` holds the ones that work today. This table is the plan.

| Skill | What the hands do, and on what | What code can check | What it cannot |
| --- | --- | --- | --- |
| **Chest compressions, adult** | Kneel, two hands in the middle of a firm cushion on the floor | Number, rate, every pause and its length, straight arms. By camera or by a phone under the cushion | Depth, force, full release, the place on a real chest, breaths |
| **Chest compressions, child** | One hand, or two, on a smaller cushion | The same, and whether one hand or two are at work | The same |
| **Chest compressions, baby** | Two thumbs on a rolled towel, the fingers around it | Number, rate and pauses, with the camera close to the hands | The same, and the hold of the fingers behind the back |
| **A full round with a defibrillator** | Compressions, two sheets of paper as pads on the cushion, hands off for the shock, compressions again | The order, the place of each pad on the cushion, hands away during the shock, the length of every pause, the time to the shock | Whether the pads would stick to a real chest |
| **Pressure on a heavy bleeding** | Two hands press a folded towel on a cushion or on the own thigh | How long it is held, every time the hands let go, one hand or two, weight above straight arms | Force, and whether the bleeding would stop |
| **Choking, adult: back blows** | Five blows with the heel of the hand on a cushion that stands upright | Separate blows, their number, a swing against a pat | Force, the exact place on a back |
| **Choking, adult: abdominal thrusts** | Five pulls inwards and upwards on a cushion held in front of the belly | Number, separate pulls, both hands together | Force, the exact place |
| **Choking, baby** | Five blows on a doll along the forearm, turn it over, five pushes with two thumbs | In part: the number and the change between the two | Head lower than the body, force |
| **Turning somebody onto the side** | On a willing person, or on a rolled blanket | In part: that the body was turned and how long it took | An open airway |

The skills that code can only time or ask about, and that a person mostly needs to read about.
They are lessons, and they do not become practices:

- Cooling a burn: twenty minutes of running water. Only the time matters.
- Stroke: what to look at and what to ask. It is knowledge and a phone call.
- A seizure: move things away, a cushion under the head, look at the clock.
- Low blood sugar, a nosebleed, fainting and raised legs, heat, cold, poisoning, an electric shock.
- Reaching out to somebody in the water: knowing not to jump in.
- Holding a head still after a fall: easy to do, only the patience is hard.
- An adrenaline pen: worth trying once with a marker pen on the thigh, but one minute teaches it.
- The call to the ambulance is trained by speaking, not with the hands. It has its own place.

Blows and thrusts are only ever given to a cushion, and compressions never to a healthy person.

## Using a practice on a screen

```ts
import { usePractice } from "@/practice/react";
import { say } from "@/practice";

const { practice, state } = usePractice("compressions", { video });
```

- `practice.start()` from a click. The state goes `asking`, `loading`, `placing`, `ready`, `doing`, `finished`, or `failed`.
- `state.trouble[0]` says why the code cannot see enough. `state.hint` is the one thing to say now.
- `state.readings` are the live numbers, the most important first. A value of `null` means "not known now".
- `practice.onEvent(...)` tells of every single compression, pause and step: hang sounds and marks on it.
- `practice.onSight(...)` runs for every picture and gives points for a drawing over the video. `push` follows the hands without delay, while a compression is counted about a quarter of a second after its deepest point. The first three are counted together, because one movement alone may be anything.
- `state.result` has the findings, and `notMeasured`: the screen must name these too.
- `say` has plain English for every code.

Without a camera, play a recording:

```ts
const example = await loadExample("compressions"); // from "@/practice"
usePractice("compressions", { replay: example });
```

The example has a good stretch, one that is too fast, a pause, one that is too slow with bent arms,
and a good one at the end. It is a calculated movement and says so in `note`.

The points are in the picture as the camera gives it, from 0 to 1. If the video is mirrored, mirror the drawing too.
